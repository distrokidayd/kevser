import {classicDb} from "../../lib/classicServer";
import {publicName} from "../../lib/publication.mjs";
import {auth} from "@clerk/nextjs/server";
import {visibleContributions,authorAppeal} from "../../lib/appealWindow.mjs";

export async function GET(request) {
  return listComments(new URL(request.url).searchParams.get("book"));
}

export async function POST(request) {
  const body = await request.json().catch(() => null);
  return listComments(body?.book_slug);
}

async function listComments(slug) {
  if (typeof slug !== "string" || !slug.trim()) {
    return Response.json({ok:false,error:"Kitap belirtilmedi."},{status:400});
  }
  const db=classicDb();
  const rows=[];
  const pageSize=500;
  for(let offset=0; ; offset+=pageSize){
    const {data,error}=await db.rpc("book_comment_sections",{p_slug:slug})
      .order("score",{ascending:false}).order("created_at",{ascending:false,nullsFirst:false})
      .order("id").range(offset,offset+pageSize-1);
    if(error)return Response.json({ok:false,error:"Katkılar yüklenemedi."},{status:503});
    rows.push(...data);
    if(data.length<pageSize)break;
  }
  const {userId}=await auth();
  const visible=visibleContributions(rows,userId);
  const authors=[...new Set(visible.filter(r=>r.edition!=null&&r.status==="active").map(r=>r.user_id).filter(Boolean))];
  const names=new Map();
  for(let i=0;i<authors.length;i+=75){
    const {data,error}=await db.from("profiles").select("id,username,email").in("id",authors.slice(i,i+75));
    if(!error)for(const profile of data||[])names.set(profile.id,publicName(profile));
  }
  for(const row of visible)if(row.edition!=null)row.author=names.get(row.user_id)||null;
  const own=visible.filter(row=>row.status==="suspended");
  for(let i=0;i<own.length;i+=50){
    const batch=own.slice(i,i+50);
    const {data,error}=await db.from("reports")
      .select("id,contribution_id,publisher_votes,admin_decision,admin_decided_at,appeals(user_id,contribution_id)")
      .in("contribution_id",batch.map(row=>row.id)).is("reply_id",null);
    if(error||!data||data.length>=1000)continue;
    for(const row of batch)row.appeal=authorAppeal(data.filter(r=>r.contribution_id===row.id),userId);
  }
  return Response.json({ok:true,data:visible},{headers:{"Cache-Control":"private, no-store"}});
}
