import {databaseKey} from "./previewKey.mjs";
import "server-only";
import { createClient } from "@supabase/supabase-js";

export function classicDb() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, databaseKey(process.env),
    {auth:{persistSession:false,autoRefreshToken:false}});
}

export async function classicEditions(workId) {
  let query = classicDb().from("classic_editions").select("id,work_id,language,is_original,price_kurus,source_kind").order("language");
  if (workId) query = query.eq("work_id",workId);
  const { data,error } = await query;
  if (error) throw Error("Katalog şu anda yüklenemedi.");
  return data;
}
