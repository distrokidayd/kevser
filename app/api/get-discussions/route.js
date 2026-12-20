import {databaseKey} from "../../lib/previewKey.mjs";
import {attachReplyPeople} from "../../lib/replyPeople.mjs";
import {replyMediaEnabled} from "../../lib/replyMedia.mjs";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";
import {visibleReplies} from "../../lib/readerReplies.mjs";
import { createClient } from "@supabase/supabase-js";
import {auth} from "@clerk/nextjs/server";

export async function POST(req) {
  try {
    const { book_slug, edition } = await req.json();

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      databaseKey(process.env)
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

    const hidden=new Set();
    if(edition&&process.env.KEVSER_WRITTEN_V2==="enabled"){
      for(let i=0;i<threads.length;i+=75){
        const ids=threads.slice(i,i+75).map(t=>t.contribution_id);
        const result=await supabase.from("written_sections").select("contribution_id,origin").in("contribution_id",ids);
        if(result.error)return Response.json({ok:false,error:"Baskı doğrulanamadı."},{status:503});
        for(const r of result.data)if(r.origin!==edition)hidden.add(r.contribution_id);
      }
    }
    const {userId}=await auth();
    for(const thread of threads||[]){
      thread.discussion_replies=visibleReplies(thread.discussion_replies||[],userId);
    }
    const visible=(threads||[]).filter(t=>!hidden.has(t.contribution_id));
    if(process.env.VERCEL_ENV==='preview'&&!previewSealsOnly(process.env)&&process.env.KEVSER_SUHUF==='enabled')await attachReplyPeople(supabase,visible,userId);
    return Response.json({
      ok: true,
      replyMedia:!!userId&&replyMediaEnabled(process.env),
      ownerRemoval:!!userId&&process.env.KEVSER_OWNER_REMOVAL==="enabled"&&!previewSealsOnly(process.env),
      replyVotes:!!userId&&process.env.KEVSER_REPLY_VOTES==="enabled"&&!previewSealsOnly(process.env),
      authorReplies:!!userId&&process.env.KEVSER_REPLY_AUTHOR==="enabled"&&!previewSealsOnly(process.env),
      data: visible
    },{headers:{"Cache-Control":"private, no-store"}});

  } catch (err) {
    return Response.json({ ok: false, error: err.message });
  }
}
