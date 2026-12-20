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

// Additional consent check for preview writes. Route-level authorization still applies.
export async function hasTestProfile(env,userId,read=fetch){
 if(env.VERCEL_ENV!=="preview"||env.KEVSER_TEST_SUPABASE_REF!=="bkrywohaiusdzdiljadp"||
   typeof userId!=="string"||!/^user_[A-Za-z0-9]+$/.test(userId))return false;
 const key=databaseKey(env);
 const url=new URL("/rest/v1/profiles",env.NEXT_PUBLIC_SUPABASE_URL);
 url.searchParams.set("select","id,username");
 url.searchParams.set("id","eq."+userId);
 url.searchParams.set("email","is.null");
 const headers={apikey:key};
 if(key.startsWith("eyJ"))headers.Authorization="Bearer "+key;
 const response=await read(url,{headers,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(6000)});
 if(!response.ok)throw Error("Test profili kontrol edilemedi.");
 const rows=await response.json();
 return Array.isArray(rows)&&rows.length===1&&rows[0]?.id===userId&&/^Deneme-[0-9a-f]{8}$/.test(rows[0].username);
}
