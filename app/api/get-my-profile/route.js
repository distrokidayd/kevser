import {databaseKey,previewProfileResponse} from "../../lib/previewKey.mjs";
import { auth } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";

export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return Response.json(
        { success: false, error: "Giriş yapılmamış." },
        { status: 401 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      databaseKey(process.env)
    );

    const { data, error } = await supabase
      .from("profiles")
      .select(process.env.VERCEL_ENV==="preview"?"id,username,email,site_language,native_language,known_languages,role":"*")
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      return Response.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    const details=process.env.VERCEL_ENV==="preview"?previewProfileResponse(data,userId):{profile:data||null};
    return Response.json({
      success: true,...details,
      role: details.profile?.role || "user",
      isPublisher: details.profile?.role === "publisher",
    },{headers:{"Cache-Control":"private, no-store"}});
  } catch (err) {
    return Response.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
