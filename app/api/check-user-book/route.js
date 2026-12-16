import { createClient } from "@supabase/supabase-js";
import { currentUser } from "@clerk/nextjs/server";
import {memberSeals} from "../../lib/memberSeals";

export async function POST(req) {
  try {
    const user = await currentUser();

    if (!user) {
      return Response.json({ ok: true, hasBook: false });
    }

    const { book_slug } = await req.json();

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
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
      .eq("user_id", user.id)
      .eq("book_id", book.id);
    const seals=error?null:await memberSeals(supabase,user.id,data);
    if(!seals)return Response.json({ok:false,hasBook:false},{status:503});

    return Response.json({
      ok: true,
      hasBook: seals.size>0,member:user.id,book_slug
    },{headers:{"Cache-Control":"private, no-store"}});

  } catch (err) {
    return Response.json({ ok: false, error: "Mühür kontrol edilemedi." },{status:503});
  }
}
