import {centralProfiles,socialProfileLinks} from "../../lib/readerSuhuf.mjs";
import works from "../../lib/klasikler.json";
import {workPaths} from "../../lib/classicLabels";
import {authorUpdates} from "../../lib/authorUpdates.mjs";
import {socialPage} from "../../lib/socialInbox.mjs";
import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";
import {messagesEnabled} from "../../lib/readerFeatures.mjs";
export async function POST(request){
  if(process.env.KEVSER_READER_RELATIONS!=="enabled"||previewSealsOnly(process.env))return Response.json({error:"Kapalı"},{status:409});
  const {userId}=await auth();
  if(!userId)return Response.json({error:"Giriş gerekli"},{status:401});
  const input=await request.json().catch(()=>null);
  if(input?.member!==userId)return Response.json({error:"Oturum değişti."},{status:409});
  if(input.operation==="list"){
    try{
      const db=classicDb();
      const page=await socialPage(db,userId,input.tab,input.page);
      if(input.tab==="friends")page.messages=messagesEnabled(process.env);
      if(input.tab==="following"){
        try{page.rows=await authorUpdates(db,page.rows,works,workPaths)}
        catch{page.updatesUnavailable=true}
      }
      if(centralProfiles(process.env))page.rows=await socialProfileLinks(db,page.rows);
      return Response.json({...page,viewer:userId},{headers:{"Cache-Control":"private, no-store"}});
    }catch{return Response.json({error:"Liste alınamadı."},{status:409})}
  }
  if(!["member","author"].includes(input?.kind)||typeof input.target!=="string"||!input.target.trim()||input.target.length>256||
    !["read","request","accept","decline","cancel","follow","unfollow"].includes(input.operation))
    return Response.json({error:"Geçersiz işlem"},{status:400});
  const {data,error}=await classicDb().rpc("reader_relationship",{actor:userId,kind:input.kind,target:input.target,operation:input.operation});
  if(error)return Response.json({error:"İşlem tamamlanamadı."},{status:409});
  const messages=data?.relation==="friend"&&input.kind==="member"&&
    messagesEnabled(process.env);
  return Response.json({...data,messages},{headers:{"Cache-Control":"no-store"}});
}
