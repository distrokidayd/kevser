import {languageNames} from "../../lib/classicLabels";
import {readingAliases,savedReading} from "../../lib/readingLanguage.mjs";
import {databaseKey} from "../../lib/previewKey.mjs";
import { createClient } from "@supabase/supabase-js";

export async function POST(req) {
  try {
    const { contributionId, targetLanguage } = await req.json();

    const aliases=readingAliases(targetLanguage,languageNames);
    if (typeof contributionId!=="string"||!contributionId.trim()||!aliases.length) {
      return Response.json(
        {
          success: false,
          error: "Katkı kimliğini ve hedef dili kontrol edin.",
        },
        { status: 400 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      databaseKey(process.env)
    );

    const active=await supabase.from("contributions").select("id,content,source_language").eq("type","commentary").eq("id",contributionId).eq("status","active").maybeSingle();
    if(active.error)return Response.json({success:false,error:"Katkı kontrol edilemedi."},{status:503});
    if(!active.data)return Response.json({success:false,error:"Katkı bulunamadı."},{status:404});
    const { data, error } = await supabase
      .from("contribution_translations")
      .select("contribution_id,target_language,source_language,original_content,translated_content")
      .eq("contribution_id", contributionId)
      .in("target_language",aliases);

    if (error) {
      return Response.json(
        { success: false, error: "Çeviri okunamadı." },
        { status: 500 }
      );
    }

    return Response.json({
      success: true,
      translation: savedReading(data,active.data,targetLanguage,languageNames),
    },{headers:{"Cache-Control":"private, no-store"}});
  } catch (err) {
    return Response.json(
      { success: false, error: "Çeviri okunamadı." },
      { status: 500 }
    );
  }
}
