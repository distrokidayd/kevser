import {databaseKey} from "../../lib/previewKey.mjs";
import { createClient } from "@supabase/supabase-js";
import {matchesReader} from "../../lib/readerReplies.mjs";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";
import { auth } from "@clerk/nextjs/server";
import {memberSeals} from "../../lib/memberSeals";

export async function POST(req) {
  try {
    if(previewSealsOnly(process.env))return Response.json({ok:false},{status:409});
    const session=await auth();
    if(!session.userId)return Response.json({ok:false},{status:401});
    if(!matchesReader(req.headers,session))return Response.json({ok:false},{status:409});
    const {book_slug}=await req.json().catch(()=>null)||{};
    if(typeof book_slug!=="string"||!book_slug.trim())return Response.json({ok:false},{status:400});

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      databaseKey(process.env)
    );

    const { data: book } = await supabase
      .from("books")
      .select("id")
      .eq("slug", book_slug)
      .single();

    if (!book) {
      return Response.json({ ok: false });
    }

    const { data,error } = await supabase
      .from("user_books")
      .select("id,book_id,seal_code,verified")
      .eq("user_id", session.userId)
      .eq("book_id", book.id);
    const seals=error?null:await memberSeals(supabase,session.userId,data);
    if(!seals)return Response.json({ok:false,hasBook:false},{status:503});

    return Response.json({
      ok: true,
      hasBook: seals.size>0,member:session.userId,book_slug
    },{headers:{"Cache-Control":"private, no-store"}});

  } catch (err) {
    return Response.json({ ok: false, error: "Mühür kontrol edilemedi." },{status:503});
  }
}
