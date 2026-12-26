import {candidateScores} from "../../../lib/scoreSummary.mjs";
import {matchesSelectionSession,loadSelectionBook} from "../../../lib/roundImpact.mjs";
import {replyMediaEnabled} from "../../../lib/replyMedia.mjs";
import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../../lib/classicServer";
import {previewSealsOnly} from "../../../lib/sealPreview.mjs";

async function getAdmin(request){
  const {userId,sessionId}=await auth();
  if(!matchesSelectionSession(request.headers,sessionId))return null;
  return userId && userId===process.env.ADMIN_USER_ID ? userId : null;
}
function fail(status){
  return Response.json({error:status},{status});
}
export async function GET(request){
  if(!await getAdmin(request))return fail(403);
  const db=classicDb();
  const slug=new URL(request.url).searchParams.get("book");
  const {data:policy,error}=await db.from("selection_policy").select("*").single();
  if(error)return fail(503);
  const books=await db.from("books").select("id,title,author,slug").order("title");
  if(books.error)return fail(503);
  const {selected,book,round,issue}=await loadSelectionBook(books.data,slug,
    selected=>db.rpc("review_book_round",{p_slug:selected}));
  const history=round&&book?await db.from("book_selection_rounds")
    .select("edition,threshold,carried,published_at,selection_mean,cutoff,book_selection_entries(count)")
    .eq("book_id",book.id).order("edition",{ascending:false}):{data:[]};
  const readOnly=previewSealsOnly(process.env);
  const mediaEnabled=process.env.VERCEL_ENV==="preview"&&!readOnly;
  const scores=round&&mediaEnabled?await candidateScores(db,round.selected):null;
  return Response.json({scores,readOnly,mediaEnabled,replyPlayback:mediaEnabled&&replyMediaEnabled(process.env),policy,books:books.data,selected,round,issue,history:history.error?null:history.data},
    {headers:{"Cache-Control":"private, no-store"}});
}
export async function POST(request){
  const admin=await getAdmin(request);
  if(!admin)return fail(403);
  if(previewSealsOnly(process.env))return fail(403);
  const body=await request.json().catch(()=>null);
  if(body?.action==="record"){
    if(typeof body.slug!=="string" || typeof body.version!=="string" || body.published!==true)return fail(400);
    const result=await classicDb().rpc("record_book_round",{p_slug:body.slug,p_version:body.version,p_admin:admin});
    if(result.error)return fail(result.error.code==="P1201"?409:503);
    return Response.json({edition:result.data});
  }
  if(!Number.isInteger(body?.floor)||body.floor>=0||body.floor < -2147483648||typeof body.version!=="string")return fail(400);
  const limits={};
  if(body.minimumMain!==undefined||body.minimumOverall!==undefined){
    if(![body.minimumMain,body.minimumOverall].every(v=>Number.isInteger(v)&&v>=0&&v<=2147483647))return fail(400);
    limits.minimum_main=body.minimumMain;
    limits.minimum_overall=body.minimumOverall;
  }
  const {data,error}=await classicDb().from("selection_policy")
    .update({...limits,removal_floor:body.floor,changed_by:admin,changed_at:new Date().toISOString()})
    .eq("singleton",true).eq("changed_at",body.version).select("changed_at").maybeSingle();
  if(error)return fail(503);
  return data?Response.json({ok:true}):fail(409);
}
