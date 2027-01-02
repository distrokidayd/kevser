// Builds a reviewable SQL transaction for the December preview baseline.
// Does not connect to any database.
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {readerUpdates,migrationSql,writtenPreview,relationPreview,messagePreview,creditPreview} from "./previewFresh.mjs";
const read=name=>readFileSync(new URL("../supabase/migrations/20261215_"+name+".sql",import.meta.url),"utf8");
export function functionsOnly(name){
 const sql=read(name);
 const start=sql.indexOf("create function public.");
 if(start<0)throw Error("Missing function in "+name);
 return sql.slice(start).replace(/^create function public\./gm,"create or replace function public.");
}
export function previewUpgrade(){
 const setup=["active_book_seals","media_entry","target_seal","publisher_review","appeal_resolution","submit_publisher","review_application"];
 const functions=["rank_book_comments","book_selection_progress","book_comment_sections","preview_round","record_round",
   "book_vote","submit_book_comment","suggest_translation","discussion_reply"];
 return [
  "begin;",
  "set local lock_timeout='5s';",
  `do $$ begin
   if to_regclass('public.active_book_seals') is not null
      or to_regclass('public.contribution_media') is not null
      or to_regclass('public.publisher_acceptances') is not null
      or to_regprocedure('public.claim_book_seal(text,text)') is null
      or to_regprocedure('public.record_book_round(text,text,text)') is null
      or to_regclass('public.vote_allowances') is null
      or to_regclass('public.written_sections') is not null
   then raise exception 'Unexpected database baseline'; end if;
  end $$;`,
  functionsOnly("claim_book_seal"),
  ...setup.map(read),
  ...functions.map(functionsOnly),
  ...readerUpdates.map(migrationSql),
  writtenPreview(),
  relationPreview(),
  messagePreview(),
  creditPreview(),
  "commit;"
 ].join("\n");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)process.stdout.write(previewUpgrade());
