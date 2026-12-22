import { auth } from "@clerk/nextjs/server";
import { randomBytes,createHash } from "node:crypto";
import { classicDb } from "../../../lib/classicServer";
import { workPaths } from "../../../lib/classicLabels";
import {previewSealsOnly} from "../../../lib/sealPreview.mjs";

function fail(status,error){
  return Response.json({success:false,error},{status});
}

async function catalog(db){
  const editions=await db.from("classic_editions")
    .select("id,work_id,language,is_original,books!inner(id,slug,title,author)")
    .order("work_id").order("is_original",{ascending:false}).order("id");
  if(editions.error)throw Error("catalog");
  return editions.data.flatMap(edition=>{
    const path=workPaths[edition.work_id];
    const book=path?.join("-")===edition.books.slug && edition.books;
    return book?[{id:edition.id,bookId:book.id,title:book.title,author:book.author,
      language:edition.language,original:edition.is_original,authorCode:path[0]}]:[];
  });
}

export async function GET(){
  const {userId}=await auth();
  if(!userId||userId!==process.env.ADMIN_USER_ID)return fail(403,"Yönetici girişi gerekiyor.");
  try{
    const editions=await catalog(classicDb());
    return Response.json({editions,canIssue:!previewSealsOnly(process.env)},{headers:{"Cache-Control":"private, no-store"}});
  }catch{return fail(503,"Baskılar alınamadı.")}
}

export async function POST(request){
  if(previewSealsOnly(process.env))return fail(403,"Önizlemede gerçek mühür oluşturulamaz.");
  const {userId}=await auth();
  if(!userId||userId!==process.env.ADMIN_USER_ID)return fail(403,"Yönetici girişi gerekiyor.");
  const body=await request.json().catch(()=>null);
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(body?.requestId||"")){
    return fail(400,"İşlem numarası geçersiz.");
  }
  const db=classicDb();
  const edition=(await catalog(db)).find(item=>item.id===body.edition);
  if(!edition)return fail(400,"Kayıtlı bir baskı seçin.");
  const profile=await db.from("profiles").upsert({id:userId},{onConflict:"id",ignoreDuplicates:true});
  if(profile.error)return fail(503,"Yönetici kaydı doğrulanamadı.");
  const token=randomBytes(16).toString("hex").toUpperCase();
  const checksum=createHash("sha256").update(token).digest("hex").slice(0,4).toUpperCase();
  const result=await db.from("seal_codes").upsert({
    id:body.requestId,code:"KEV-"+token+"-"+checksum,book_id:edition.bookId,
    publisher_code:"KEV",author_code:edition.authorCode,genre_code:"klasikler",
    content_area:"book",language_code:edition.language,contributor_code:edition.original?"original":"translation",
    product_number:edition.id,checksum,created_by:userId,is_used:false
  },{onConflict:"id",ignoreDuplicates:true});
  if(result.error)return fail(503,"Mühür kaydı doğrulanamadı.");
  const {data,error}=await db.from("seal_codes").select("code").eq("id",body.requestId)
    .eq("created_by",userId).eq("book_id",edition.bookId).eq("product_number",edition.id).eq("is_used",false).maybeSingle();
  if(error||!data)return fail(409,"Bu işlem için kullanılabilir mühür yok.");
  return Response.json({success:true,code:data.code},{headers:{"Cache-Control":"private, no-store"}});
}
