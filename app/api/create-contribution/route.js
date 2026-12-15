import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";

export async function POST(req){
 if(previewSealsOnly(process.env))return Response.json({ok:false,error:"Önizlemede katkı yayımlanamaz. Taslağınızı indirebilirsiniz."},{status:409});
 const {userId}=await auth();
 if(!userId)return Response.json({ok:false,error:"Katkı göndermek için giriş yapın."},{status:401});
 const body=await req.json().catch(()=>null);
 if(typeof body?.content!=="string" || !body.content.trim() || body.content.length>5000 || typeof body.book_slug!=="string" || body.type!=="commentary"){
   return Response.json({ok:false,error:"Eseri ve katkı metnini kontrol edin."},{status:400});
 }
 const {data,error}=await classicDb().rpc("submit_book_comment",{p_member:userId,p_slug:body.book_slug,p_content:body.content});
 if(!error)return Response.json({ok:true,id:data});
 const messages={P1001:[403,"Önce bu kitabı mühür koduyla kitaplığınıza ekleyin."],P1002:[429,"Günlük üç katkı hakkınızı kullandınız. Yeni gün Türkiye saatiyle başlar."]};
 const [status,message]=messages[error.code]||[503,"Katkı şu anda kaydedilemedi."];
 return Response.json({ok:false,error:message},{status});
}
