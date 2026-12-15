import { auth } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req) {
  try {
    const { userId } = await auth();

    if (!userId || userId!==process.env.ADMIN_USER_ID) {
      return Response.json(
        { success: false, error: "Yönetici erişimi gerekiyor." },
        { status: 403 }
      );
    }

    if(process.env.KEVSER_PUBLISHER_AGREEMENT!=="enabled")return Response.json({success:false,error:"Sözleşme değişiklikleri henüz açılmadı."},{status:503});
    const { agreementText } = await req.json();

    if (typeof agreementText!=="string" || !agreementText.trim() || agreementText.length>60000) {
      return Response.json(
        { success: false, error: "Sözleşme 1 ile 60.000 karakter arasında olmalıdır." },
        { status: 400 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    const { error } = await supabase
      .from("platform_settings")
      .upsert(
        [
          {
            key: "publisher_agreement",
            value: agreementText.trim(),
            updated_at: new Date().toISOString(),
          },
        ],
        {
          onConflict: "key",
        }
      );

    if (error) {
      return Response.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    return Response.json({
      success: true,
      agreementText: agreementText.trim(),
    });
  } catch (err) {
    return Response.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
