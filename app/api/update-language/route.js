import {databaseKey,profileReadMatches,profileReadFailure,matchesTestAlias} from "../../lib/previewKey.mjs";
import { auth } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";
import {languagePreferences} from "../../lib/languagePreferences.mjs";
import {translations} from "../../lib/translations";
import {languageNames} from "../../lib/classicLabels";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";

export async function POST(req) {
  if(previewSealsOnly(process.env))return Response.json({success:false,error:"Deneme dilleri yalnız bu sekmede saklanır."},{status:409});
  try {
    const { userId,sessionId } = await auth();

    if (!userId) {
      return Response.json(
        { success: false, error: "Giriş yapılmamış." },
        { status: 401 }
      );
    }

    const preview=process.env.VERCEL_ENV==="preview";
    if(preview&&!profileReadMatches({userId,sessionId},req.headers))return profileReadFailure(409);
    const menus=Object.keys(translations);
    const fields=languagePreferences(await req.json().catch(()=>null),[...menus,...Object.values(languageNames)],menus);
    if (!fields) {
      return Response.json(
        { success: false, error: "Dil seçimlerini kontrol edin." },
        { status: 400 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      databaseKey(process.env)
    );

    const query = supabase
      .from("profiles")
      .update(fields)
      .eq("id", userId);
    if(preview){
      const profile=await supabase.from("profiles").select("id,username").eq("id",userId).is("email",null).maybeSingle();
      if(profile.error)return profileReadFailure();
      if(!matchesTestAlias(profile.data,userId))return profileReadFailure(409);
      query.is("email",null).eq("username",profile.data.username);
    }
    const {data,error}=await query.select("native_language,known_languages,site_language").maybeSingle();

    if (error) {
      return Response.json(
        { success: false, error: "Dil tercihleri kaydedilemedi." },
        { status: 500 }
      );
    }

    if(!data)return Response.json({success:false,error:"Üye kaydı bulunamadı. Sayfayı yenileyin."},{status:404});
    return Response.json({success:true,profile:data});
  } catch (err) {
    return Response.json(
      { success: false, error: "Dil tercihleri kaydedilemedi." },
      { status: 500 }
    );
  }
}
