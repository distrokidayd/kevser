import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";
import {postInput} from "../../lib/suhufPosts.mjs";

export async function POST(req){
 if(process.env.VERCEL_ENV!=="preview"||previewSealsOnly(process.env)||process.env.KEVSER_SUHUF!=="enabled"||
   req.headers.get("origin")!==new URL(req.url).origin)return Response.json({}, {status:403});
 const {userId}=await auth();
 if(!userId)return Response.json({}, {status:401});
 const input=await req.json().catch(()=>null);
 const row=postInput(input);
 if(!row)return Response.json({}, {status:400});
 const id=input.key.slice(2),table=classicDb().from("suhuf_posts");
 const op=input.revision===0?table.insert({...row,id,member:userId}):
   table.update(row).eq("member",userId).eq("id",id).eq("revision",input.revision);
 const {error,data}=await op.select("revision,created_at").maybeSingle();
 if(error||!data)return Response.json({error:"İşlem doğrulanamadı. Kayıtları yenileyip kontrol edin."},{status:409});
 return Response.json({revision:data.revision,added:data.created_at});
}
