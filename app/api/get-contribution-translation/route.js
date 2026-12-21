import {databaseKey} from "../../lib/previewKey.mjs";
import { createClient } from "@supabase/supabase-js";

export async function POST(req) {
  try {
    const { contributionId, targetLanguage } = await req.json();

    if (!contributionId || !targetLanguage) {
      return Response.json(
        {
          success: false,
          error: "contributionId ve targetLanguage zorunludur.",
        },
        { status: 400 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      databaseKey(process.env)
    );

    const active=await supabase.from("contributions").select("id,content").eq("type","commentary").eq("id",contributionId).eq("status","active").maybeSingle();
    if(active.error)return Response.json({success:false,error:"Katkı kontrol edilemedi."},{status:503});
    if(!active.data)return Response.json({success:false,error:"Katkı bulunamadı."},{status:404});
    const { data, error } = await supabase
      .from("contribution_translations")
      .select("contribution_id,target_language,source_language,original_content,translated_content")
      .eq("contribution_id", contributionId)
      .eq("target_language", targetLanguage)
      .maybeSingle();

    if (error) {
      return Response.json(
        { success: false, error: "Çeviri okunamadı." },
        { status: 500 }
      );
    }

    return Response.json({
      success: true,
      translation: data?.original_content===active.data.content?data:null,
    },{headers:{"Cache-Control":"private, no-store"}});
  } catch (err) {
    return Response.json(
      { success: false, error: "Çeviri okunamadı." },
      { status: 500 }
    );
  }
}
