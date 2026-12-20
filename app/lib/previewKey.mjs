export function databaseKey(env){
 if(env.VERCEL_ENV!=="preview")return env.SUPABASE_SERVICE_ROLE_KEY;
 const ref=env.KEVSER_TEST_SUPABASE_REF;
 if(!ref&&!env.KEVSER_PREVIEW_SECRET_KEY&&env.VERCEL_GIT_COMMIT_REF!=="codex/secim-usulu-parsomen")return env.SUPABASE_SERVICE_ROLE_KEY;
 if(ref!=="bkrywohaiusdzdiljadp"||env.NEXT_PUBLIC_SUPABASE_URL!=="https://"+ref+".supabase.co"||!env.KEVSER_PREVIEW_SECRET_KEY)
   throw Error("Önizleme veritabanı ayarları eksik veya uyuşmuyor.");
 return env.KEVSER_PREVIEW_SECRET_KEY;
}
