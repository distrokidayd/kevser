import { createClient } from "@supabase/supabase-js";
import {auth} from "@clerk/nextjs/server";

export async function GET() {
  try {
    const {userId}=await auth();
    if(!userId)return Response.json({success:false,error:"Giriş gerekli."},{status:401});
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    if(userId!==process.env.ADMIN_USER_ID){
      const profile=await supabase.from("profiles").select("is_publisher").eq("id",userId).maybeSingle();
      if(profile.error || !profile.data?.is_publisher)return Response.json({success:false,error:"Yayıncı erişimi gerekli."},{status:403});
    }
    const { data, error } = await supabase
      .from("reports")
      .select("id,contribution_id,reply_id,reason,created_at,publisher_votes,admin_decision")
      .order("created_at", { ascending: false });

    if (error) {
      return Response.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    return Response.json({
      success: true,
      reports: data.map(row=>({...row,content_id:row.contribution_id||row.reply_id})),
    },{headers:{"Cache-Control":"private, no-store"}});
  } catch (err) {
    return Response.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
