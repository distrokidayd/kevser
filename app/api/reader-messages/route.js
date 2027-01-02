import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";
import {matchesReader} from "../../lib/readerReplies.mjs";
import {validId} from "../../lib/replyMedia.mjs";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";

const json=(value,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"private, no-store"}});
export async function POST(request){
 if(process.env.VERCEL_ENV!=="preview"||process.env.KEVSER_READER_MESSAGES!=="enabled"||
   process.env.KEVSER_READER_RELATIONS!=="enabled"||previewSealsOnly(process.env))return json({},404);
 if(request.headers.get("origin")!==new URL(request.url).origin)return json({},403);
 const session=await auth();
 if(!session.userId)return json({},401);
 if(!matchesReader(request.headers,session))return json({},409);
 const input=await request.json().catch(()=>null);
 if(typeof input?.peer!=="string"||!input.peer.trim()||input.peer.length>256||input.peer===session.userId)return json({},400);
 const args={actor:session.userId,peer:input.peer};
 if(input.operation==="send"){
  if(!validId(input.request)||typeof input.body!=="string"||!input.body.trim()||[...input.body].length>4000)return json({},400);
  Object.assign(args,{body_text:input.body.trim(),request_key:input.request});
 }else if(input.operation==="list"){
  if(input.before!=null&&!validId(input.before))return json({},400);
  args.older_than=input.before??null;
 }else return json({},400);
 const {data,error}=await classicDb().rpc("reader_conversation",args);
 if(error)return json({},error.code==="42501"?403:error.code==="22023"?409:503);
 return json(data);
}
