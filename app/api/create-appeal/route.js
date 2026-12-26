import {databaseKey} from "../../lib/previewKey.mjs";
import { auth } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";
import {matchesReader} from "../../lib/readerReplies.mjs";
import {appealWindow,validReviewTarget} from "../../lib/appealWindow.mjs";

import {previewSealsOnly} from "../../lib/sealPreview.mjs";
export async function POST(req){
  if(previewSealsOnly(process.env))return Response.json({ok:false,success:false,error:"Ortak önizlemede kayıt değiştirilemez."},{status:409});
  try {
    const session=await auth();
    const {userId}=session;

    if (!userId) {
      return Response.json(
        { success: false, error: "Giriş yapılmamış." },
        { status: 401 }
      );
    }

    if(!matchesReader(req.headers,session))return Response.json({success:false,error:"Oturum değişti. Sayfayı yenileyin."},{status:409});
    const { contributionId,replyId,reason } = await req.json().catch(()=>null) || {};
    const target=replyId||contributionId;

    if (!validReviewTarget(contributionId,replyId)||
        typeof reason!=="string" || !reason.trim()) {
      return Response.json(
        { success: false, error: "Eksik veri." },
        { status: 400 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      databaseKey(process.env)
    );

    const fail=(status,error)=>Response.json({success:false,error},{status});
    const own=await supabase.from(replyId?"discussion_replies":"contributions").select("id").eq("id",target)
      .eq("user_id",userId).eq("status","suspended").maybeSingle();
    if(own.error)throw own.error;
    if(!own.data)return fail(403,"Yalnızca kendi askıya alınmış içeriğinize itiraz edebilirsiniz.");
    const reports=await supabase.from("reports").select("id,publisher_votes,admin_decision,admin_decided_at")
      .eq(replyId?"reply_id":"contribution_id",target).is(replyId?"contribution_id":"reply_id",null);
    if(reports.error)throw reports.error;
    const windowInfo=appealWindow(reports.data);
    if(!windowInfo)return fail(409,"İtiraza açık bir askıya alma kararı bulunamadı.");
    const {reportId,end}=windowInfo;
    const prior=await supabase.from("appeals").select("id").eq("report_id",reportId).limit(1);
    if(prior.error)throw prior.error;
    const already=()=>Response.json({success:true,message:"Bu karar için itirazınız zaten kayıtlı."});
    if(prior.data.length)return already();
    if(Date.now()>=end)return fail(410,"Bu karar için 24 saatlik itiraz süresi doldu.");
    const { error } = await supabase.from("appeals").insert([
      {
        // One appeal per report, including simultaneous submissions.
        id:reportId,
        report_id: reportId,
        contribution_id: contributionId||null,
        reply_id:replyId||null,
        status:"pending",
        user_id: userId,
        reason: reason.trim(),
      },
    ]);

    if(error?.code==="23505")return already();
    if(error)throw error;

    return Response.json({
      success: true,
    });
  } catch (err) {
    return Response.json(
      { success: false, error: "İtiraz kaydı doğrulanamadı. Yeniden deneyin." },
      { status: 503 }
    );
  }
}
