import {matchesReader} from "../../lib/readerReplies.mjs";
import {databaseKey} from "../../lib/previewKey.mjs";
import { createClient } from "@supabase/supabase-js";
import {auth} from "@clerk/nextjs/server";
import {reportReview,reportFields,reviewMediaType} from "../../lib/reportReview.mjs";
import {previewSealsOnly,replyMediaEnabled} from "../../lib/sealPreview.mjs";

export async function GET(req) {
  try {
    const session=await auth();
    const {userId}=session;
    if(!userId)return Response.json({success:false,error:"Giriş gerekli."},{status:401});
    if(previewSealsOnly(process.env))return Response.json({success:false,error:"Ortak önizlemede inceleme kapalı."},{status:403});
    if(!matchesReader(req.headers,session))return Response.json({success:false,error:"Oturum değişti. Sayfayı yenileyin."},{status:409});
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      databaseKey(process.env)
    );

    const admin=userId===process.env.ADMIN_USER_ID;
    const profile=await supabase.from("profiles").select("is_publisher").eq("id",userId).maybeSingle();
    const publisher=profile.data?.is_publisher===true;
    if(!admin && !publisher)return Response.json({success:false,error:"Yayıncı erişimi gerekli."},{status:403});
    const { data, error } = await supabase
      .from("reports")
      .select(reportFields(admin,replyMediaEnabled(process.env)))
      .order("created_at", { ascending: false });

    if (error) {
      return Response.json(
        { success: false, error: "Şikâyetler yüklenemedi." },
        { status: 500 }
      );
    }

    const enabled=process.env.KEVSER_PUBLISHER_REVIEW==="enabled";
    const media=enabled&&process.env.VERCEL_ENV==="preview"&&!previewSealsOnly(process.env);
    return Response.json({
      success: true,
      canResolve:admin && enabled,
      reports: data.map(row=>{
        const review=reportReview(row,userId,admin,Date.now(),publisher&&enabled);
        return {...review,mediaType:media?reviewMediaType(row,review,admin):null};
      }),
    },{headers:{"Cache-Control":"private, no-store"}});
  } catch (err) {
    return Response.json(
      { success: false, error: "Şikâyetler yüklenemedi." },
      { status: 500 }
    );
  }
}
