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
  return <Studio lang={lang} account={state.userId} ownerLink={link}/>;
}
