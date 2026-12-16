import { createClient } from "@supabase/supabase-js";
import {auth} from "@clerk/nextjs/server";
import {reportReview} from "../../lib/reportReview.mjs";

export async function GET() {
  try {
    const {userId}=await auth();
    if(!userId)return Response.json({success:false,error:"Giriş gerekli."},{status:401});
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    const admin=userId===process.env.ADMIN_USER_ID;
    const profile=await supabase.from("profiles").select("is_publisher").eq("id",userId).maybeSingle();
    const publisher=profile.data?.is_publisher===true;
    if(!admin && !publisher)return Response.json({success:false,error:"Yayıncı erişimi gerekli."},{status:403});
    const { data, error } = await supabase
      .from("reports")
      .select("id,contribution_id,reply_id,reason,created_at,publisher_votes,admin_decision,admin_decided_at,contributions(content,status,user_id),discussion_replies(content,status,user_id)"+(admin?",appeals(id,reason,status,contribution_id,reply_id,user_id)":""))
      .order("created_at", { ascending: false });

    if (error) {
      return Response.json(
        { success: false, error: "Şikâyetler yüklenemedi." },
        { status: 500 }
      );
    }

    return Response.json({
      success: true,
      canResolve:admin && process.env.KEVSER_PUBLISHER_REVIEW==="enabled",
      reports: data.map(row=>reportReview(row,userId,admin,Date.now(),publisher && process.env.KEVSER_PUBLISHER_REVIEW==="enabled")),
    },{headers:{"Cache-Control":"private, no-store"}});
  } catch (err) {
    return Response.json(
      { success: false, error: "Şikâyetler yüklenemedi." },
      { status: 500 }
    );
  }
}
