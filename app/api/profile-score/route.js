import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";
import {profileScore} from "../../lib/profileScore.mjs";

export async function GET(){
  const {userId}=await auth();
  const {status,...body}=await profileScore(userId,process.env,classicDb);
  return Response.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
}
