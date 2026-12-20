import {databaseKey} from "../../lib/previewKey.mjs";
import { auth } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";

export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return Response.json({
        success: true,
        siteLanguage: "Türkçe",
        source: "guest_default",
      });
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      databaseKey(process.env)
    );

    const { data, error } = await supabase
      .from("profiles")
      .select("site_language,native_language")
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      return Response.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    return Response.json({
      success: true,
      siteLanguage: data?.site_language || data?.native_language || "Türkçe",
      nativeLanguage: data?.native_language || "Türkçe",
      source: data ? "profile" : "default",
    });
  } catch (err) {
    return Response.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
