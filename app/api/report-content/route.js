import {databaseKey} from "../../lib/previewKey.mjs";
import { createClient } from "@supabase/supabase-js";
import {validReviewTarget,sameComplaint} from "../../lib/appealWindow.mjs";
import {matchesReader} from "../../lib/readerReplies.mjs";
import { auth } from "@clerk/nextjs/server";

import {previewSealsOnly} from "../../lib/sealPreview.mjs";
export async function POST(req){
  if(previewSealsOnly(process.env))return Response.json({ok:false,success:false,error:"Ortak önizlemede kayıt değiştirilemez."},{status:409});
  try {
    const session=await auth();
    const {userId}=session;

    if (!userId) {
      return Response.json(
        { ok: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    if(!matchesReader(req.headers,session))return Response.json({ok:false,error:"Oturum değişti. Sayfayı yenileyin."},{status:409});
    const { contribution_id, reply_id, reason, requestId } = await req.json().catch(()=>null)||{};

    if (!validReviewTarget(requestId,null)||!validReviewTarget(contribution_id,reply_id)||(reason!=null&&typeof reason!=="string")) {
      return Response.json(
        { ok: false, error: "Şikayet edilecek içerik bulunamadı" },
        { status: 400 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      databaseKey(process.env)
    );

    const complaint={id:requestId,contribution_id:contribution_id||null,reply_id:reply_id||null,
      reported_by:userId,reason:reason?.trim()||"Uygunsuz içerik"};
    async function existing(){
      const prior=await supabase.from("reports").select("contribution_id,reply_id,reported_by,reason")
        .eq("id",requestId).eq("reported_by",userId).maybeSingle();
      if(prior.error)throw prior.error;
      if(!prior.data)return null;
      return sameComplaint(prior.data,complaint)?Response.json({ok:true,duplicate:true}):
        Response.json({ok:false,error:"Şikâyet bilgileri değişti. Sayfayı yenileyin."},{status:409});
    }
    const previous=await existing();
    if(previous)return previous;
    const entry=await supabase.from(reply_id?"discussion_replies":"contributions")
      .select("id").eq("id",reply_id||contribution_id).eq("status","active").maybeSingle();
    if(entry.error)throw entry.error;
    if(!entry.data)return Response.json(
      {ok:false,error:"Bu içerik şikâyete açık değil."},{status:409});
    const {error}=await supabase.from("reports").insert(complaint);
    if(error?.code==="23505"){
      const repeated=await existing();
      if(repeated)return repeated;
    }
    if (error) {
      return Response.json(
        { ok: false, error: "Şikâyet kaydedilemedi." },
        { status: 500 }
      );
    }

    return Response.json({
      ok: true
    });

  } catch (err) {
    return Response.json(
      { ok: false, error: "Şikâyet kaydedilemedi." },
      { status: 500 }
    );
  }
}
