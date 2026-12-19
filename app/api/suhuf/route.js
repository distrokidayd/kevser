import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";
import {pageInput} from "../../lib/suhuf.mjs";
const enabled=()=>process.env.VERCEL_ENV==="preview"&&process.env.KEVSER_SUHUF==="enabled"&&!previewSealsOnly(process.env);
const json=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(req){
 const handle=new URL(req.url).searchParams.get("handle");
 if(!enabled())return handle===null?json({offline:true}):json({},404);
 const db=classicDb();
 if(handle!==null){
   if(!/^[a-z0-9_]{3,32}$/.test(handle))return json({},404);
   const {data,error}=await db.rpc("suhuf_view",{p_handle:handle});
   return error?json({},503):data?json(data):json({},404);
 }
 const {userId}=await auth();
 if(!userId)return json({},401);
 const [{data:p,error},items]=await Promise.all([db.from("suhuf_pages").select("*").eq("member",userId).maybeSingle(),db.rpc("suhuf_items",{p_member:userId})]);
 if(error||items.error)return json({},503);
 return json({page:p?{handle:p.handle,name:p.display_name,theme:p.theme,two:p.two_columns,tabs:p.tabs,hidden:p.hidden,bio:p.bio,visible:p.visible,revision:p.revision}:null,items:items.data});
}
export async function POST(req){
 if(!enabled()||req.headers.get("origin")!==new URL(req.url).origin)return json({},403);
 const {userId}=await auth();
 if(!userId)return json({},401);
 const input=await req.json().catch(()=>null),row=pageInput(input);
 if(!row)return json({},400);
 const table=classicDb().from("suhuf_pages");
 const op=input.revision===0?table.insert({...row,member:userId}):table.update(row).eq("member",userId).eq("revision",input.revision).eq("handle",row.handle);
 const {data,error}=await op.select("revision").maybeSingle();
 if(error?.code==="23505")return json({error:"Bu kullanıcı adı veya hesap zaten kayıtlı."},409);
 if(error||!data)return json({error:"Kaydedilemedi. Sayfayı yenileyip tekrar deneyin."},409);
 return json(data);
}
