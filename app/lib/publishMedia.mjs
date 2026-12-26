import {randomUUID,createHash} from "node:crypto";
import {mediaBucket} from "./readerMedia.mjs";
import {mediaKind} from "./localMedia.mjs";

// Check the container signature as well as the browser's declared type.
export function matches(bytes,type){
  if(bytes.length<12)return false;
  const at=(offset,text)=>bytes.subarray(offset,offset+text.length).toString("latin1")===text;
  switch(type){
    case "image/png":return at(0,"\x89PNG\r\n\x1a\n")&&at(12,"IHDR");
    case "image/jpeg":return at(0,"\xff\xd8\xff");
    case "image/webp":return at(0,"RIFF")&&at(8,"WEBP");
    case "audio/wav":case "audio/x-wav":return at(0,"RIFF")&&at(8,"WAVE");
    case "audio/ogg":return at(0,"OggS");
    case "audio/mpeg":return at(0,"ID3")||(bytes[0]===255&&(bytes[1]&230)===226);
    case "audio/webm":case "video/webm":return at(0,"\x1a\x45\xdf\xa3")&&bytes.subarray(0,128).includes("webm");
    case "video/mp4":case "audio/mp4":case "audio/x-m4a":case "video/quicktime":
      return at(4,"ftyp")&&bytes.readUInt32BE(0)>=12&&bytes.readUInt32BE(0)<=bytes.length;
    default:return false;
  }
}
const fail=(status,error)=>({status,error});
const sealError=fail(403,"Önce bu eserin mührünü kitaplığınıza ekleyin.");
const unknown=fail(503,"Kayıt doğrulanamadı. Katkılar listesini kontrol edin.");
const exhausted=fail(429,"Bugünkü üç katkı hakkınızı kullandınız. Tüm kitaplar için ortak hakkınız Türkiye saatiyle gece yarısı yenilenir.");
// contributions.created_at is a UTC timestamp. The locked database write
// remains authoritative if a concurrent contribution takes the last slot.
export function contributionDayStart(now=new Date()){
  const date=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Istanbul",year:"numeric",month:"2-digit",day:"2-digit"}).format(now);
  return new Date(date+"T00:00:00+03:00").toISOString();
}
export async function contributionAllowance(db,member,now=new Date()){
 if(!member)return null;
 const start=contributionDayStart(now);
 const {data,error}=await db.from("contributions").select("id").eq("user_id",member)
   .gte("created_at",start).limit(3);
 if(error||!Array.isArray(data))return null;
 return {remaining:Math.max(0,3-data.length),renewIn:Date.parse(start)+86400000-now.getTime()};
}
export async function publishMedia(db,member,form){
  const file=form.get("file"),kind=mediaKind(file);
  const [edition,slug,section,note,description]=["edition","book","section","note","description"].map(k=>form.get(k)??"");
  if(!member)return fail(401,"Oturum açın.");
  if(form.getAll("member").length!==1||form.get("member")!==member)
    return fail(409,"Oturum değişti. Taslağınızı indirip sayfayı yenileyin.");
  if(!kind||!file.arrayBuffer||form.getAll("file").length!==1||form.has("caption")||
     [edition,slug,section,note,description].some(s=>typeof s!=="string"||s.includes("\0"))||
     !edition||edition.length>100||!slug||slug.length>300||!note.trim()||description.length>60000)
    return fail(400,"Dosya, baskı ve açıklamayı kontrol edin.");
  const content=[section.trim(),note.trim()].filter(Boolean).join("\n\n");
  if(content.length>5000)return fail(400,"Bölüm ve açıklama toplamı 5.000 karakteri aşamaz.");
  if(file.size>3*1024*1024)return fail(413,"Deneme için en fazla 3 MiB seçin.");
  const bytes=Buffer.from(await file.arrayBuffer());
  if(!matches(bytes,file.type))return fail(415,"Dosyanın içeriği belirtilen biçimle uyuşmuyor.");
  const book=await db.from("books").select("id").eq("slug",slug).maybeSingle();
  if(book.error)return unknown;
  if(!book.data)return fail(404,"Eser bulunamadı.");
  const work=book.data.id;
  const version=await db.from("classic_editions").select("id").eq("id",edition).eq("book_id",work).maybeSingle();
  if(version.error)return unknown;
  if(!version.data)return fail(400,"Baskı bu esere ait değil.");
  const seal=await db.from("active_book_seals").select("copy_id").eq("user_id",member).eq("book_id",work).limit(1).maybeSingle();
  if(seal.error)return unknown;
  if(!seal.data)return sealError;
  const digest=createHash("sha256").update(bytes).digest("hex");
  const existing=()=>db.from("contribution_media").select("contribution_id,object_id,edition_id")
    .eq("member_id",member).eq("book_id",work).eq("digest",digest).maybeSingle();
  const repeated=row=>row.edition_id===edition?{status:200,duplicate:true}:
    fail(409,"Bu dosyayı aynı eserin başka bir baskısına eklediniz. Katkınız yalnızca o baskıda görünür. Yeni bir katkı hakkı kullanılmadı.");
  const before=await existing();
  if(before.error)return unknown;
  if(before.data)return repeated(before.data);
  const usage=await db.from("contributions").select("id").eq("user_id",member)
    .gte("created_at",contributionDayStart()).limit(3);
  if(usage.error)return fail(503,"Katkı hakkınız kontrol edilemedi. Dosya yüklenmedi.");
  if(usage.data.length>=3)return exhausted;
  const bucket=db.storage.from(mediaBucket),object=randomUUID();
  const upload=await bucket.upload(object,bytes,{contentType:file.type,upsert:false});
  if(upload.error)return fail(503,"Dosya yüklenemedi.");
  const result=await db.rpc("register_media_entry",{p_member:member,p_edition:edition,p_object:object,
    p_digest:digest,p_kind:kind,p_content:content,p_description:description.trim()});
  // Never remove a possibly committed object after an uncertain network response.
  if(result.error){
    const rejection=new Map([["P1001",sealError],["P1002",exhausted],
      ["22023",fail(400,"Katkı bilgilerini kontrol edin.")] ]).get(result.error.code);
    if(!rejection)return unknown;
    await bucket.remove([object]);
    return rejection;
  }
  const after=await existing();
  if(after.error||!after.data||after.data.contribution_id!==result.data)return unknown;
  const duplicate=after.data.object_id!==object;
  if(duplicate){
    await bucket.remove([object]);
    return repeated(after.data);
  }
  return {status:200,duplicate};
}
