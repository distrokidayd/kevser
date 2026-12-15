import {readFile} from "node:fs/promises";
import path from "node:path";

export async function GET(){
  if(process.env.VERCEL_ENV!=="preview")return new Response(null,{status:404});
  const html=await readFile(path.join(process.cwd(),"design","popular.html"),"utf8");
  return new Response(html,{headers:{"Content-Type":"text/html; charset=utf-8","X-Robots-Tag":"noindex"}});
}
