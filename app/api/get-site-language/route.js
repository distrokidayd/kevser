import {profileLanguages} from "../../lib/languagePreferences.mjs";
import {languageNames} from "../../lib/classicLabels";
import {translations} from "../../lib/translations";
import {databaseKey,profileReadMatches,profileReadFailure,matchesTestAlias} from "../../lib/previewKey.mjs";
import { auth } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";

export async function GET(request) {
  try {
    const { userId,sessionId } = await auth();
    const preview=process.env.VERCEL_ENV==="preview";
    const options={headers:{"Cache-Control":"private, no-store"}};

    if (!userId) {
      return Response.json({
        success: true,
        siteLanguage: "Türkçe",
        source: "guest_default",
      },options);
    }
    if(preview&&!profileReadMatches({userId,sessionId},request.headers))return profileReadFailure(409);

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      databaseKey(process.env)
    );

    const query = supabase
      .from("profiles")
      .select(preview?"id,username,site_language,native_language":"site_language,native_language")
      .eq("id", userId);
    if(preview)query.is("email",null);
    const {data,error}=await query.maybeSingle();

    if(error)return profileReadFailure();
    if(preview&&data&&!matchesTestAlias(data,userId))return profileReadFailure(409);

    const {siteLanguage,nativeLanguage}=profileLanguages(data,languageNames,Object.keys(translations));
    return Response.json({
      success: true,
      siteLanguage,
      nativeLanguage: nativeLanguage||siteLanguage,
      source: data ? "profile" : "default",
    },options);
  }catch{return profileReadFailure()}
}
