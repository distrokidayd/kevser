import {submissionMatches} from "../../lib/writtenDrafts.mjs";
import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";
import {workPaths} from "../../lib/classicLabels";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";

async function resolveEdition(db,id){
  if(typeof id!=="string" || !id || id.length>100)return null;
  const {data,error}=await db.from("classic_editions").select("work_id,books!inner(slug)").eq("id",id).maybeSingle();
  if(error)throw error;
  const slug=workPaths[data?.work_id]?.join("-");
  return slug && data.books.slug===slug ? slug : null;
}

export async function GET(request){
  const db=classicDb();
  const edition=new URL(request.url).searchParams.get("edition");
  const slug=await resolveEdition(db,edition);
  if(!slug)return Response.json({error:"Baskı bulunamadı."},{status:404});
  const {data,error}=await db.from("contributions").select("id,content,books!inner(slug)")
    .eq("books.slug",slug).eq("type","translation").eq("status","active")
    .order("created_at",{ascending:false});
  if(error)return Response.json({error:"Çeviriler yüklenemedi."},{status:503});
  const items=[];
  for(const row of data){
    let entry;
    try{entry=JSON.parse(row.content)}catch{continue}
    if(entry?.edition===edition && ["source","section","translation","language"].every(k=>typeof entry[k]==="string")){
      items.push({...entry,id:row.id});
    }
  }
  return Response.json({items},{headers:{"Cache-Control":"no-store"}});
}

export async function POST(request){
  if(previewSealsOnly(process.env))return Response.json({error:"Önizlemede çevirinizi taslak olarak saklayabilirsiniz."},{status:409});
  const {userId}=await auth();
  if(!userId)return Response.json({error:"Öneri paylaşmak için giriş yapın."},{status:401});
  const db=classicDb();
  const body=await request.json().catch(()=>null);
  if(!submissionMatches(userId,body))return Response.json({error:"Oturum değişti. Çeviri önerisi kaydedilmedi."},{status:409});
  const slug=await resolveEdition(db,body?.edition);
  if(!slug || !["section","source","translation","language"].every(k=>typeof body[k]==="string" && body[k].trim())){
    return Response.json({error:"Baskı ve metin alanlarını kontrol edin."},{status:400});
  }
  const {data,error}=await db.rpc("suggest_translation",{
    p_member:userId,p_slug:slug,p_edition:body.edition,p_section:body.section,
    p_source:body.source,p_translation:body.translation,p_language:body.language
  });
  if(!error)return Response.json({id:data});
  if(error.code==="P1003")return Response.json({error:"Bu baskı eserle eşleşmiyor. Taslağınızı kaydedip baskıyı kontrol edin."},{status:409});
  if(error.code==="P1001")return Response.json({error:"Önce bu eseri mühür koduyla kitaplığınıza ekleyin."},{status:403});
  if(error.code==="P1002")return Response.json({error:"Bugünkü üç katkı hakkınızı kullandınız. Taslağınızı kaydedip yarın tekrar deneyebilirsiniz."},{status:429});
  return Response.json({error:"Öneri kaydedilemedi."},{status:503});
}
