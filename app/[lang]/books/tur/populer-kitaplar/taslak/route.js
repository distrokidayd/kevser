import {readFile} from "node:fs/promises";
import path from "node:path";
import samples from "../../../../../lib/popularSamples.json";

export async function GET(){
  if(process.env.VERCEL_ENV!=="preview")return new Response(null,{status:404});
  const html=await readFile(path.join(process.cwd(),"design","popular.html"),"utf8");
  const page=html.replace("/*SAMPLES*/[]",()=>JSON.stringify(samples).replaceAll("<","\\u003c"));
  return new Response(page,{headers:{"Content-Type":"text/html; charset=utf-8","X-Robots-Tag":"noindex"}});
}
