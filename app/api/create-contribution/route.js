import {validCommentLanguage} from "../../lib/commentDrafts.mjs";
import {matchesReader} from "../../lib/readerReplies.mjs";
import {contributionAllowance} from "../../lib/publishMedia.mjs";
import {writtenSubmission,submissionMatches} from "../../lib/writtenDrafts.mjs";
import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";
import {publisherBookRef} from "../../lib/publication.mjs";
import {houses} from "../../lib/houseServer";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";

export async function GET(req){
 const reply=(data,status)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
 if(process.env.VERCEL_ENV!=="preview"||previewSealsOnly(process.env)||process.env.KEVSER_WRITTEN_V2!=="enabled")return reply({},404);
 const session=await auth();
 if(!session.userId||!matchesReader(req.headers,session))return reply({},401);
 const data=await contributionAllowance(classicDb(),session.userId);
 return data?reply(data,200):reply({},503);
}

export async function POST(req){
 if(previewSealsOnly(process.env))return Response.json({ok:false,error:"Önizlemede katkı yayımlanamaz. Taslağınızı indirebilirsiniz."},{status:409});
 const session=await auth();
 const {userId}=session;
 if(!userId)return Response.json({ok:false,error:"Katkı göndermek için giriş yapın."},{status:401});
 if(!matchesReader(req.headers,session))return Response.json({ok:false,error:"Oturum değişti. Katkı kaydedilmedi."},{status:409});
 const body=await req.json().catch(()=>null);
 if(!submissionMatches(userId,body))return Response.json({ok:false,error:"Oturum değişti. Katkı kaydedilmedi."},{status:409});
 const enabled=process.env.KEVSER_WRITTEN_V2==="enabled";
 if(typeof body?.book_slug!=="string"||body.type!=="commentary")return Response.json({ok:false,error:"Eseri kontrol edin."},{status:400});
 const args={p_member:userId,p_slug:body.book_slug};
 let rpc="submit_book_comment";
 if(body.draft){
   if(!enabled)return Response.json({ok:false,error:"Bu baskıda yapılandırılmış gönderim kapalı."},{status:409});
   if(typeof body.origin!=="string")return Response.json({ok:false,error:"Baskı gerekli."},{status:400});
   try{Object.assign(args,writtenSubmission(body.draft),{p_origin:body.origin});}
   catch{return Response.json({ok:false,error:"Katkı alanlarını kontrol edin."},{status:400});}
   rpc="submit_written_section";
 }else{
   if(typeof body.content!=="string"||!body.content.trim()||(!enabled&&body.content.length>5000))
     return Response.json({ok:false,error:"Katkı metnini kontrol edin."},{status:400});
   if(enabled&&process.env.VERCEL_ENV==="preview"&&body.language!==undefined){
     if(!validCommentLanguage(body.language))return Response.json({ok:false,error:"Katkının dilini kontrol edin."},{status:400});
     args.p_language=body.language;
   }
   args.p_content=body.content;
 }
 if(body.book_slug.startsWith("pub-")){
   const ref=publisherBookRef(body.book_slug);
   if(!ref||body.draft&&(args.p_origin!==args.p_slug||args.p_linked.length))
     return Response.json({ok:false,error:"Yayınevi baskısını kontrol edin."},{status:400});
   try{
     const [house]=await houses(ref.house);
     if(!house?.books.some(book=>book.id===ref.book))
       return Response.json({ok:false,error:"Bu kitap artık yayınevi sayfasında görünmüyor."},{status:404});
   }catch{return Response.json({ok:false,error:"Yayınevi doğrulanamadı."},{status:503})}
 }
 const {data,error}=await classicDb().rpc(rpc,args);
 if(!error)return Response.json({ok:true,id:data});
 const messages={22023:[400,"Baskı ve katkı bilgilerini kontrol edin."],P1003:[409,"Bu yazı daha önce farklı bilgilerle gönderilmiş."],P1001:[403,"Önce bu kitabı mühür koduyla kitaplığınıza ekleyin."],P1002:[429,"Günlük üç katkı hakkınızı kullandınız. Yeni gün Türkiye saatiyle başlar."]};
 const [status,message]=messages[error.code]||[503,"Katkı şu anda kaydedilemedi."];
 return Response.json({ok:false,error:message,...(error.code==="P1001"?{code:"SEAL_REQUIRED"}:{})},{status});
}
