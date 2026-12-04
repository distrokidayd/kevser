import { auth } from "@clerk/nextjs/server";
import { classicDb } from "../../lib/classicServer";

export async function GET() {
  const {userId}=await auth();
  if (!userId) return Response.json({error:"Giriş gerekli."},{status:401});
  const {data,error}=await classicDb().from("classic_library")
    .select("edition_id,status,classic_editions(work_id,language,price_kurus)")
    .eq("member_id",userId).order("added_at",{ascending:false});
  if(error) return Response.json({error:"Kitaplık yüklenemedi."},{status:503});
  return Response.json({items:data},{headers:{"Cache-Control":"private, no-store"}});
}

export async function POST(request) {
  const {userId}=await auth();
  if (!userId) return Response.json({error:"Kitaplığına eklemek için giriş yap."},{status:401});
  const body=await request.json().catch(()=>null);
  if(typeof body?.edition!=="string" || body.edition.length>100)
    return Response.json({error:"Geçersiz baskı."},{status:400});
  const {data,error}=await classicDb().rpc("add_classic_edition",{member:userId,edition:body.edition});
  if(error) return Response.json({error:"Baskı kitaplığa eklenemedi."},{status:error.code==="P0002"?404:503});
  return Response.json({status:data});
}
