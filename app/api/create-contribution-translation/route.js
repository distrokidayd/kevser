import {databaseKey} from "../../lib/previewKey.mjs";
import { createClient } from "@supabase/supabase-js";
import { translateText } from "../../lib/translate";
import {translationCreationEnabled} from "../../lib/readingLanguage.mjs";

export async function POST(req) {
  if(!translationCreationEnabled(process.env.VERCEL_ENV))return Response.json({success:false,error:"Denemede yeni çeviri oluşturulmaz."},{status:409});
  try {
    const { contributionId, targetLanguage } = await req.json();

    if (!contributionId || !targetLanguage) {
      return Response.json(
        { success: false, error: "contributionId ve targetLanguage zorunludur." },
        { status: 400 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      databaseKey(process.env)
    );

    const { data: contribution, error: contributionError } = await supabase
      .from("contributions")
      .select("id,content,source_language").eq("type","commentary")
      .eq("id", contributionId)
      .eq("status","active")
      .single();

    if (contributionError || !contribution) {
      return Response.json(
        { success: false, error: "Katkı bulunamadı." },
        { status: 404 }
      );
    }

    const { data: existingTranslation } = await supabase
      .from("contribution_translations")
      .select("contribution_id,target_language,source_language,original_content,translated_content")
      .eq("contribution_id", contributionId)
      .eq("target_language", targetLanguage)
      .maybeSingle();

    if (existingTranslation) {
      return Response.json({
        success: true,
        translation: existingTranslation.original_content===contribution.content?existingTranslation:null,
        cached: true,
      });
    }

    const translated = await translateText({
      text: contribution.content,
      sourceLang: contribution.source_language || "auto",
      targetLang: targetLanguage,
    });

    if (!translated.success) {
      return Response.json(
        { success: false, error: translated.error || "Çeviri oluşturulamadı." },
        { status: 500 }
      );
    }

    const { data: insertedTranslation, error: insertError } = await supabase
      .from("contribution_translations")
      .insert([
        {
          contribution_id: contributionId,
          source_language: contribution.source_language || "auto",
          target_language: targetLanguage,
          original_content: contribution.content,
          translated_content: translated.translatedText,
          provider: translated.provider || "free_api",
        },
      ])
      .select("contribution_id,target_language,source_language,original_content,translated_content")
      .single();

    if (insertError) {
      return Response.json(
        { success: false, error: insertError.message },
        { status: 500 }
      );
    }

    return Response.json({
      success: true,
      translation: insertedTranslation,
      cached: false,
    });
  } catch (err) {
    return Response.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
