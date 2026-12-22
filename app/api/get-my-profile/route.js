import {databaseKey,previewProfileResponse,profileReadMatches,profileReadFailure} from "../../lib/previewKey.mjs";
import { auth } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";

export async function GET(request) {
  try {
    const { userId,sessionId } = await auth();

    if(!userId)return profileReadFailure(401);
    if(process.env.VERCEL_ENV==="preview"&&!profileReadMatches({userId,sessionId},request.headers))
      return profileReadFailure(409);

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      databaseKey(process.env)
    );

    const { data, error } = await supabase
      .from("profiles")
      .select(process.env.VERCEL_ENV==="preview"?"id,username,email,site_language,native_language,known_languages,role":"*")
      .eq("id", userId)
      .maybeSingle();

    if(error)return profileReadFailure();

    const details=process.env.VERCEL_ENV==="preview"?previewProfileResponse(data,userId):{profile:data||null};
    return Response.json({
      success: true,...details,
      role: details.profile?.role || "user",
      isPublisher: details.profile?.role === "publisher",
    },{headers:{"Cache-Control":"private, no-store"}});
  }catch{return profileReadFailure()}
}
