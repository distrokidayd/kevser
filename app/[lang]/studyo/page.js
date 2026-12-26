import {classicDb} from "../../lib/classicServer";
import {studioShelf} from "../../lib/studioPlan.mjs";
import catalog from "../../lib/klasikler.json";
import {redirect} from "next/navigation";
import {memberStudio} from "../../lib/publisherStateServer";
import Studio from "../../publishers/Studio";
export default async function Page({params}){
  const {lang}=await params;
  const state=await memberStudio().catch(()=>null);
  if(!state?.approved)redirect("/"+lang+"/profile?sekme=yayinci");
  const owner=process.env.KEVSER_BOOK_EDITOR_OWNER_ID||process.env.ADMIN_USER_ID;
  const target=process.env.KEVSER_BOOK_EDITOR_URL;
  const link=state.userId===owner && (target?.startsWith("https://")||target==="http://127.0.0.1:48762/")?target:null;
  let shelf=[];
  try{
    const {data,error}=await classicDb().from("classic_editions")
      .select("id,work_id,language,source_kind,source_ref,price_kurus")
      .eq("source_kind","catalog").eq("price_kurus",0);
    if(!error)shelf=studioShelf(catalog,data);
  }catch{/* Local file editing remains available if the catalogue is offline. */}
  return <Studio shelf={shelf} lang={lang} account={state.userId} approvedSession={state.sessionId} ownerLink={link}/>;
}
