import {matchesReader} from "../../lib/readerReplies.mjs";
import {editionRows} from "../../lib/readerMedia.mjs";
import {centralProfiles,publicHandles} from "../../lib/readerSuhuf.mjs";
import {sectionForEdition} from "../../lib/writtenDrafts.mjs";
import {classicDb} from "../../lib/classicServer";
import {publicName} from "../../lib/publication.mjs";
import {auth} from "@clerk/nextjs/server";
import {visibleContributions,authorAppeal} from "../../lib/appealWindow.mjs";

export async function GET(request) {
  return listComments(new URL(request.url).searchParams.get("book"));
}

export async function POST(request) {
  const body = await request.json().catch(() => null);
  return listComments(body?.book_slug,body?.edition,request.headers);
}

async function listComments(slug,edition,headers) {
  const session=await auth();
  const preview=process.env.VERCEL_ENV==="preview";
  if(preview&&headers&&!matchesReader(headers,session))return Response.json({ok:false,error:"Oturum değişti."},{status:409});
  const userId=preview&&!headers?null:session.userId;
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

  let visible=visibleContributions(rows,userId);
  if(process.env.KEVSER_WRITTEN_V2==="enabled"){
    try{visible=await editionRows(db,visible,edition)}
    catch{return Response.json({ok:false,error:"Medya baskısı doğrulanamadı."},{status:503})}
    const metadata=new Map();
    for(let i=0;i<visible.length;i+=75){
      const {data,error}=await db.from("written_sections").select("contribution_id,origin,linked,title,summary,category,section").in("contribution_id",visible.slice(i,i+75).map(row=>row.id));
      if(error)return Response.json({ok:false,error:"Baskı bilgileri alınamadı."},{status:503});
      for(const entry of data)metadata.set(entry.contribution_id,entry);
    }
    visible=visible.filter(r=>sectionForEdition(metadata.get(r.id),edition)).map(r=>{
      const meta=metadata.get(r.id);
      return meta?{...r,title:meta.title,summary:meta.summary,category:meta.category,section:meta.section,origin:meta.origin}:r;
    });
    const linked=visible.filter(r=>edition&&r.origin&&r.origin!==edition&&r.status==="active");
    for(let i=0;i<linked.length;i+=75){
      const batch=linked.slice(i,i+75);
      const {data,error}=await db.from("linked_reply_totals")
        .select("contribution_id,reply_count,reply_delta").in("contribution_id",batch.map(r=>r.id));
      if(error)continue;
      const totals=new Map(data.map(t=>[t.contribution_id,t]));
      for(const row of batch){
        const entry=totals.get(row.id);
        if(entry&&Number.isSafeInteger(entry.reply_count)&&Number.isSafeInteger(entry.reply_delta))
          row.linkedTotals={count:entry.reply_count,delta:entry.reply_delta};
      }
    }
  }
  const authors=[...new Set(visible.filter(r=>r.status==="active").map(r=>r.user_id).filter(Boolean))];
  if(process.env.VERCEL_ENV==="preview"&&process.env.KEVSER_SUHUF==="enabled"){
    const handles=centralProfiles(process.env)?await publicHandles(db,authors):new Map();
    for(const row of visible)row.suhufHandle=row.status==="active"?handles.get(row.user_id)||null:null;
  }
  const names=new Map();
  for(let i=0;i<authors.length;i+=75){
    const {data,error}=await db.from("profiles").select("id,username,email").in("id",authors.slice(i,i+75));
    if(!error)for(const profile of data||[])names.set(profile.id,publicName(profile));
  }
  for(const row of visible)if(row.status==="active")row.author=names.get(row.user_id)||null;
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
