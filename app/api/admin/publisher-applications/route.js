import {publisherReviewAccess} from "../../../lib/reportReview.mjs";
import {previewSealsOnly} from "../../../lib/sealPreview.mjs";
import {databaseKey} from "../../../lib/previewKey.mjs";
import { createClient } from "@supabase/supabase-js";
import {auth} from "@clerk/nextjs/server";

export async function GET(request) {
  try {
    const {userId}=await auth();
  const status=publisherReviewAccess(request,userId,process.env.ADMIN_USER_ID,previewSealsOnly(process.env));
  if(status!==200)return Response.json({success:false,error:status===409?"Oturum değişti. Sayfayı yenileyin.":"Yönetici erişimi gerekiyor."},{status,headers:{"Cache-Control":"private, no-store"}});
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
        { success: false, error: "Başvurular yüklenemedi." },
        { status: 500 }
      );
    }

    return Response.json({
      success: true,
      catalogPreview:process.env.VERCEL_ENV==="preview",
      applications: data || [],
    },{headers:{"Cache-Control":"private, no-store"}});
  } catch (err) {
    return Response.json(
      { success: false, error: "Başvurular yüklenemedi." },
      { status: 500 }
    );
  }
}
