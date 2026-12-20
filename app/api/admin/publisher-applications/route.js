import {databaseKey} from "../../../lib/previewKey.mjs";
import { createClient } from "@supabase/supabase-js";
import {auth} from "@clerk/nextjs/server";

export async function GET() {
  try {
    const {userId}=await auth();
    if(!userId || userId!==process.env.ADMIN_USER_ID)return Response.json({success:false},{status:403});
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      databaseKey(process.env)
    );

    const fields="id,user_id,full_name,email,phone,experience,reason,status,created_at";
    const { data, error } = await supabase
      .from("publisher_applications")
      .select(process.env.KEVSER_PUBLISHER_APPLY==="enabled"?fields+",website,social_links":fields)
      .order("created_at", { ascending: false });

    if (error) {
      return Response.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    return Response.json({
      success: true,
      applications: data || [],
    },{headers:{"Cache-Control":"private, no-store"}});
  } catch (err) {
    return Response.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
