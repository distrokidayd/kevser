export function databaseKey(env){
 if(env.VERCEL_ENV!=="preview")return env.SUPABASE_SERVICE_ROLE_KEY;
 const ref=env.KEVSER_TEST_SUPABASE_REF;
 if(!ref&&!env.KEVSER_PREVIEW_SECRET_KEY&&env.VERCEL_GIT_COMMIT_REF!=="codex/secim-usulu-parsomen")return env.SUPABASE_SERVICE_ROLE_KEY;
 if(ref!=="bkrywohaiusdzdiljadp"||env.NEXT_PUBLIC_SUPABASE_URL!=="https://"+ref+".supabase.co"||!env.KEVSER_PREVIEW_SECRET_KEY)
   throw Error("Önizleme veritabanı ayarları eksik veya uyuşmuyor.");
 return env.KEVSER_PREVIEW_SECRET_KEY;
}

// Only the authenticated subject is needed to associate a test profile.
// The alias is generated once, without copying Clerk contact information.
export function previewProfile(userId,aliasId){
 if(typeof userId!=="string"||!userId.trim())return null;
 return {id:userId,email:null,username:"Deneme-"+aliasId.slice(0,8)};
}

export function explicitPreviewRequest(userId,input){
 return typeof userId==="string"&&!!userId.trim()&&input?.action==="create-test-profile"&&input.account===userId;
}
