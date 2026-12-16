import { createClient } from "@supabase/supabase-js";
import {auth} from "@clerk/nextjs/server";

export async function POST(req) {
  try {
    const { book_slug } = await req.json();

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    const { data: book, error: bookError } = await supabase
      .from("books")
      .select("id")
      .eq("slug", book_slug)
      .single();

    if (bookError || !book) {
      return Response.json({ ok: false, error: "Kitap bulunamadı" });
    }

    const { data: threads, error } = await supabase
      .from("discussion_threads")
      .select(`
        id,
        contribution_id,
        started_by,
        created_at,
        contributions!inner (
          id,
          user_id,
          content,
          created_at,
          type
        ),
        discussion_replies (*)
      `)
      .eq("contributions.book_id", book.id)
      .eq("contributions.status", "active")
      .order("created_at", { ascending: false });

    if (error) {
      return Response.json({ ok: false, error: error.message });
    }

    const {userId}=await auth();
    for(const thread of threads||[]){
      thread.discussion_replies=(thread.discussion_replies||[])
        .filter(row=>row.status===undefined||row.status==="active"||(userId&&row.user_id===userId&&row.status==="suspended"))
        .map(({id,user_id,content,created_at,status})=>({id,user_id,content,created_at,status}));
    }
    return Response.json({
      ok: true,
      data: threads || []
    },{headers:{"Cache-Control":"private, no-store"}});

  } catch (err) {
    return Response.json({ ok: false, error: err.message });
  }
}
