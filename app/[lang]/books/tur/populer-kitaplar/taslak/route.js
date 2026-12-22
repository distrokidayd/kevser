import {readFile} from "node:fs/promises";
import path from "node:path";
import samples from "../../../../../lib/popularSamples.json";
import {auth} from "@clerk/nextjs/server";
import {renderPopular} from "../../../../../lib/popularLibrary.mjs";

export async function GET(){
  if(process.env.VERCEL_ENV!=="preview")return new Response(null,{status:404});
  const html=await readFile(path.join(process.cwd(),"design","popular.html"),"utf8");
  const {userId}=await auth();
  const page=renderPopular(html,samples,userId);
  return new Response(page,{headers:{"Content-Type":"text/html; charset=utf-8","X-Robots-Tag":"noindex","Cache-Control":"private, no-store"}});
}
