import {classicState} from "../../../lib/classicTrial.mjs";
import { auth } from "@clerk/nextjs/server";
import { classicDb } from "../../../lib/classicServer";

export async function GET(req,{params}){
  const {edition}=await params;
  const db=classicDb();
  const {data:ed,error}=await db.from("classic_editions").select("*").eq("id",edition).maybeSingle();
  if(error||!ed)return new Response(error?"Geçici erişim hatası":"Baskı bulunamadı",{status:error?503:404});
  const offer=classicState(ed);
  if(!offer.known||ed.id!==edition)return new Response("Baskı fiyatı doğrulanamadı",{status:503});
  if(offer.paid){
    const {userId}=await auth();
    if(!userId)return new Response("Giriş gerekli",{status:401});
    const {data,error:lookup}=await db.from("classic_library").select("status").eq("member_id",userId).eq("edition_id",edition).maybeSingle();
    if(lookup||data?.status!=="owned")return new Response("Kitaplık erişimi doğrulanamadı",{status:lookup?503:403});
  }
  let dest;
  if(ed.source_kind==="private"){
    const {data,error}=await db.storage.from("classic-files").createSignedUrl(ed.source_ref,120);
    if(error)return new Response("Dosya açılamadı",{status:503});
    dest=data.signedUrl;
  }else if(ed.source_kind==="external"){
    dest=ed.source_ref;
  }else{
    const u=new URL(req.url);
    const lang=u.searchParams.get("lang")||"tr";
    if(!/^[a-z]{2}$/.test(lang))return new Response("Dil geçersiz",{status:400});
    const download=u.searchParams.has("download");
    const target=new URL(download?"/eserler/"+encodeURIComponent(ed.source_ref)+".epub":"/"+lang+"/books/oku/"+encodeURIComponent(ed.source_ref),u);
    if(!download&&(ed.work_id!==ed.source_ref||ed.id!==ed.work_id+"-"+ed.language))
      target.searchParams.set("baski",ed.id);
    dest=target.href;
  }
  return new Response(null,{status:303,headers:{Location:dest,"Cache-Control":"private, no-store"}});
}
