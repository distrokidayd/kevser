import {auth} from "@clerk/nextjs/server";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";
import AdminClient from "./AdminClient";
import {readerSetup} from "../../lib/readerSetup.mjs";

export default async function AdminPage(){
  const {userId,sessionId}=await auth();
  const env=process.env;
  if(!userId||!sessionId||userId!==env.ADMIN_USER_ID)return null;
  const bookAccess=env.VERCEL_ENV==="preview"&&!previewSealsOnly(env)&&
    env.KEVSER_TEST_SUPABASE_REF==="bkrywohaiusdzdiljadp"&&
    userId===(env.KEVSER_BOOK_EDITOR_OWNER_ID||env.ADMIN_USER_ID);
  return <AdminClient key={userId} adminId={userId} verifiedSession={sessionId} bookAccess={bookAccess} setup={readerSetup(env)}/>;
}
