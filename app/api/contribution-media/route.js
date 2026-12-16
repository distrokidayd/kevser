import {classicDb} from "../../lib/classicServer";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";
import {readerMedia} from "../../lib/readerMedia.mjs";

export async function GET(req){
  const headers={"Cache-Control":"private, no-store"};
  if(process.env.VERCEL_ENV!=="preview"||previewSealsOnly(process.env))
    return new Response(null,{status:404,headers});
  try{
    const query=new URL(req.url).searchParams;
    const file=await readerMedia(classicDb(),query.get("book"),query.get("id"));
    return file?Response.json(file,{headers}):new Response(null,{status:404,headers});
  }catch{
    return new Response(null,{status:503,headers});
  }
}
