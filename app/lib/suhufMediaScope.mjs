import {createHash} from "node:crypto";

// A URL tag for native media elements, never a substitute for server authentication.
export function mediaScope({userId,sessionId}){
 if(!userId||!sessionId)return null;
 return createHash("sha256").update(JSON.stringify(["suhuf-media-v1",userId,sessionId])).digest("hex");
}
export function ownsScope(params,session){
 const expected=mediaScope(session);
 return !!expected&&params.get("scope")===expected;
}
