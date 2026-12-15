import { createClient } from "@supabase/supabase-js";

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
        discussion_replies (
          id,
          user_id,
          content,
          created_at
        )
      `)
      .eq("contributions.book_id", book.id)
      .eq("contributions.status", "active")
      .order("created_at", { ascending: false });

    if (error) {
      return Response.json({ ok: false, error: error.message });
    }

    return Response.json({
      ok: true,
      data: threads || []
    });

  } catch (err) {
    return Response.json({ ok: false, error: err.message });
  }
}
