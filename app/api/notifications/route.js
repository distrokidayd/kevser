import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";
import {inbox,inboxSessionMatches} from "../../lib/inbox.mjs";

async function respond(req){
  try{
    const {userId,sessionId}=await auth();
    if(!userId)return Response.json({success:false},{status:401});
    if(!inboxSessionMatches(req.headers,userId,sessionId))
      return Response.json({success:false},{status:409,headers:{"Cache-Control":"private, no-store"}});
    const {body,status}=await inbox(classicDb(),userId,req);
    return Response.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
  }catch{return Response.json({success:false},{status:503})}
}
export async function GET(req){return respond(req)}
export async function PATCH(req){return respond(req)}
