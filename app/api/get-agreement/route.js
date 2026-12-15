import {classicDb} from "../../lib/classicServer";
export async function GET(){
 try{
 const {data,error}=await classicDb().from("platform_settings").select("value").eq("key","publisher_agreement").maybeSingle();
 if(error)throw Error();
 const agreementText=typeof data?.value==="string"?data.value:"";
 return Response.json({success:true,agreementText,enabled:process.env.KEVSER_PUBLISHER_APPLY==="enabled"&&!!agreementText.trim()},{headers:{"Cache-Control":"no-store"}});
 }catch{return Response.json({success:false},{status:503})}
}
