import {checkShelfOffer} from "../../lib/classicTrial.mjs";
import {matchesReader} from "../../lib/readerReplies.mjs";
import { auth } from "@clerk/nextjs/server";
import { classicDb } from "../../lib/classicServer";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";

export async function GET(request) {
  const session=await auth();
  const {userId}=session;
  if (!userId) return Response.json({error:"Giriş gerekli."},{status:401});
  if(!matchesReader(request.headers,session))return Response.json({error:"Oturum değişti. Kitaplığınızı yeniden yükleyin."},{status:409});
  const {data,error}=await classicDb().from("classic_library")
    .select("edition_id,status,classic_editions(work_id,language,price_kurus)")
    .eq("member_id",userId).order("added_at",{ascending:false});
  if(error) return Response.json({error:"Kitaplık yüklenemedi."},{status:503});
  let trialCatalog;
  if(previewSealsOnly(process.env)){
    const catalog=await classicDb().from("classic_editions").select("id,work_id,language,price_kurus");
    if(catalog.error)return Response.json({error:"Örnek baskılar yüklenemedi."},{status:503});
    trialCatalog=catalog.data;
  }
  return Response.json({items:data,trialCatalog,member:userId},{headers:{"Cache-Control":"private, no-store"}});
}

export async function POST(request) {
  const session=await auth();
  const {userId}=session;
  if (!userId) return Response.json({error:"Kitaplığına eklemek için giriş yap."},{status:401});
  if(!matchesReader(request.headers,session))return Response.json({error:"Oturum değişti. Kitaplığınızı yeniden yükleyin."},{status:409});
  const body=await request.json().catch(()=>null);
  if(body?.member!==userId)return Response.json({error:"Oturum değişti. Kitaplığınızı yeniden yükleyin."},{status:409});
  if(typeof body?.edition!=="string" || body.edition.length>100)
    return Response.json({error:"Geçersiz baskı."},{status:400});
  if(previewSealsOnly(process.env))return Response.json({error:"Önizlemede seçimler yalnızca sekmede saklanır."},{status:409});
  const db=classicDb();
  const status=await checkShelfOffer(db,body.edition,body.expectedPrice);
  const changed=()=>Response.json({code:"PRICE_CHANGED",error:"Fiyat değişti. Yeni fiyatı kontrol edip tekrar seçin."},{status:409});
  if(status===409)return changed();
  if(status!==200)return Response.json({error:status===404?"Baskı bulunamadı.":"Baskı fiyatı doğrulanamadı. Sayfayı yenileyin."},{status});
  const {data,error}=await db.rpc("add_classic_offer",{member:userId,edition:body.edition,expected_price:body.expectedPrice});
  if(error?.code==="P4090")return changed();
  if(error) return Response.json({error:"Baskı kitaplığa eklenemedi."},{status:error.code==="P0002"?404:503});
  return Response.json({status:data});
}
