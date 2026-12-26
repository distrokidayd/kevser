import {profileReadMatches} from "./previewKey.mjs";
import {auth} from "@clerk/nextjs/server";
import {classicDb} from "./classicServer";
import {publisherState} from "./publisherState.mjs";

export async function memberStudio(request){
  const {userId,sessionId}=await auth();
  if(!userId||!sessionId)return null;
  if(request&&!profileReadMatches({userId,sessionId},request.headers))return null;
  if(userId===process.env.ADMIN_USER_ID)return {userId,sessionId,...publisherState(null,null,true)};
  const db=classicDb();
  const [profile,app]=await Promise.all([
    db.from("profiles").select("role,is_publisher,publisher_status").eq("id",userId).maybeSingle(),
    db.from("publisher_applications").select("status").eq("user_id",userId).order("created_at",{ascending:false}).limit(1).maybeSingle()
  ]);
  if(profile.error||app.error)throw Error("Yayıncı durumu okunamadı.");
  return {userId,sessionId,...publisherState(profile.data,app.data)};
}
