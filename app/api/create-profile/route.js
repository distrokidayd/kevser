import {randomUUID} from "node:crypto";
import {databaseKey,previewProfile,matchesTestAlias,explicitPreviewRequest} from "../../lib/previewKey.mjs";
import { createClient } from "@supabase/supabase-js";
import { auth, currentUser } from "@clerk/nextjs/server";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";

export async function POST(request) {
  if(previewSealsOnly(process.env))return Response.json({ok:false,error:"Denemede profil oluşturulmaz."},{status:409});
  try {
    if(process.env.VERCEL_ENV==="preview"){
      const {userId,sessionId}=await auth();
      if(!explicitPreviewRequest(userId,await request.json().catch(()=>null),sessionId,request.headers.get("x-kevser-session")))
        return Response.json({ok:false,error:"Test hesabını yeniden doğrula."},{status:409});
      const row=previewProfile(userId,randomUUID());
      if(!row)return Response.json({ok:false,error:"Oturum gerekli."},{status:401});
      const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,databaseKey(process.env));
      const saved=await db.from("profiles").upsert(row,{onConflict:"id",ignoreDuplicates:true});
      if(saved.error)return Response.json({ok:false,error:"Deneme profili kaydedilemedi."},{status:503});
      const result=await db.from("profiles").select("id, username").eq("id",userId).is("email",null);
      if(result.error)return Response.json({ok:false,error:"Deneme profili okunamadı."},{status:503});
      if(!matchesTestAlias(result.data?.[0],userId))
        return Response.json({ok:false,previewStatus:"ineligible"},{status:409});
      return Response.json({ok:true,data:result.data},{headers:{"Cache-Control":"private, no-store"}});
    }
    const user = await currentUser();

    if (!user) {
      return Response.json({ ok: false, error: "No user" });
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      databaseKey(process.env)
    );

    const email = user.emailAddresses?.[0]?.emailAddress || null;
    const username =
      user.username ||
      user.firstName ||
      email?.split("@")[0] ||
      "kevser_user";



    const { data, error } = await supabase
      .from("profiles")
      .upsert({
        id: user.id,
        email,
        username,

      })
      .select("id, username");

    if (error) {
      console.error("SUPABASE ERROR:", error);
      return Response.json({ ok: false, error: error.message });
    }

    return Response.json({ ok: true, data });
  } catch (err) {
    if(process.env.VERCEL_ENV==="preview")return Response.json({ok:false,error:"Deneme profili açılamadı."},{status:503});
    console.error("API ERROR:", err);
    return Response.json({ ok: false, error: err.message });
  }
}
