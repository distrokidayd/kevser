import {attachReplyAppeals} from "../../lib/appealWindow.mjs";
import {editionRows} from "../../lib/readerMedia.mjs";
import {databaseKey} from "../../lib/previewKey.mjs";
import {attachReplyPeople} from "../../lib/replyPeople.mjs";
import {replyMediaEnabled} from "../../lib/replyMedia.mjs";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";
import {visibleThread,matchesReader} from "../../lib/readerReplies.mjs";
import { createClient } from "@supabase/supabase-js";
import {auth} from "@clerk/nextjs/server";

export async function POST(req) {
  try {
    const session=await auth();
    if(process.env.VERCEL_ENV==="preview"&&!matchesReader(req.headers,session))return Response.json({ok:false,error:"Oturum değişti."},{status:409});
    const {userId}=session;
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

    const { data: sourceThreads, error } = await supabase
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
      return Response.json({ ok: false, error: "Yanıtlar yüklenemedi." });
    }

    let threads=sourceThreads;
    const hidden=new Set();
    if(edition&&process.env.KEVSER_WRITTEN_V2==="enabled"){
      try{threads=await editionRows(supabase,threads,edition,t=>t.contributions)}
      catch{return Response.json({ok:false,error:"Medya baskısı doğrulanamadı."},{status:503})}
      for(let i=0;i<threads.length;i+=75){
        const ids=threads.slice(i,i+75).map(t=>t.contribution_id);
        const result=await supabase.from("written_sections").select("contribution_id,origin").in("contribution_id",ids);
        if(result.error)return Response.json({ok:false,error:"Baskı doğrulanamadı."},{status:503});
        for(const r of result.data)if(r.origin!==edition)hidden.add(r.contribution_id);
      }
    }

    const visible=(threads||[]).filter(t=>!hidden.has(t.contribution_id)).map(t=>visibleThread(t,userId));
    if(!previewSealsOnly(process.env))await attachReplyAppeals(supabase,visible,userId);
    if(process.env.VERCEL_ENV==='preview'&&!previewSealsOnly(process.env)&&process.env.KEVSER_SUHUF==='enabled')await attachReplyPeople(supabase,visible,userId);
    return Response.json({
      ok: true,
      replyMedia:!!userId&&replyMediaEnabled(process.env),
      ownerRemoval:!!userId&&process.env.KEVSER_OWNER_REMOVAL==="enabled"&&!previewSealsOnly(process.env),
      // Guests see a sign-in trigger. The vote endpoint still requires a member.
      replyVotes:process.env.KEVSER_REPLY_VOTES==="enabled"&&!previewSealsOnly(process.env),
      authorReplies:!!userId&&process.env.KEVSER_REPLY_AUTHOR==="enabled"&&!previewSealsOnly(process.env),
      data: visible
    },{headers:{"Cache-Control":"private, no-store"}});

  } catch (err) {
    return Response.json({ ok: false, error: "Yanıtlar yüklenemedi." });
  }
}
