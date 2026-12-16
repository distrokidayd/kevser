import {readFile} from "node:fs/promises";
import path from "node:path";
import {auth} from "@clerk/nextjs/server";
import {renderSuhuf} from "../../../../../lib/suhufReader.mjs";
export async function GET(){
  if(process.env.VERCEL_ENV!=="preview")return new Response(null,{status:404});
  const html=await readFile(path.join(process.cwd(),"design","suhuf.html"),"utf8");
  const {userId}=await auth();
  return new Response(renderSuhuf(html,userId),{headers:{"Content-Type":"text/html; charset=utf-8","X-Robots-Tag":"noindex","Cache-Control":"private, no-store"}});
}
