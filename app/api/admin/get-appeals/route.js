import {publisherReviewAccess} from "../../../lib/reportReview.mjs";
import {previewSealsOnly} from "../../../lib/sealPreview.mjs";
import {databaseKey} from "../../../lib/previewKey.mjs";
import { auth } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";

export async function GET(req) {
  try {
    const {userId,sessionId}=await auth();

    if (!userId) {
      return Response.json(
        { success: false, error: "Giriş yapılmamış." },
        { status: 401 }
      );
    }

    const status=publisherReviewAccess(req,userId,process.env.ADMIN_USER_ID,previewSealsOnly(process.env),sessionId);
    if(status!==200)return Response.json({success:false,error:"Yönetici oturumunu yenileyin."},{status});
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      databaseKey(process.env)
    );

    const { data, error } = await supabase
      .from("appeals")
      .select("id,report_id,contribution_id,reply_id,reason,status,created_at")
      .order("created_at", { ascending: false });

    if (error) {
      return Response.json(
        { success: false, error: "İtirazlar alınamadı." },
        { status: 500 }
      );
    }

    return Response.json({
      success: true,
      appeals: data || [],
    },{headers:{"Cache-Control":"private, no-store"}});
  } catch (err) {
    return Response.json(
      { success: false, error: "İtirazlar alınamadı." },
      { status: 500 }
    );
  }
}
