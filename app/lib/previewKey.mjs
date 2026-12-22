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

export function explicitPreviewRequest(userId,input,sessionId,requestedSession){
 if(typeof sessionId!=="string"||!sessionId.trim()||sessionId!==requestedSession)return false;
 return typeof userId==="string"&&!!userId.trim()&&input?.action==="create-test-profile"&&input.account===userId;
}

// Additional consent check for preview writes. Route-level authorization still applies.
export function matchesTestAlias(row,userId){
 return typeof userId==="string"&&/^user_[A-Za-z0-9]+$/.test(userId)&&row?.id===userId&&
   typeof row.username==="string"&&/^Deneme-[0-9a-f]{8}$/.test(row.username);
}
export function previewProfileResponse(row,userId){
 if(row===null)return {profile:null,previewStatus:"new"};
 if(row?.email!==null||!matchesTestAlias(row,userId))return {profile:null,previewStatus:"ineligible"};
 const {id,username,site_language,native_language,known_languages,role}=row;
 return {profile:{id,username,site_language,native_language,known_languages,role},previewStatus:"ready"};
}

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
 return Array.isArray(rows)&&rows.length===1&&matchesTestAlias(rows[0],userId);
}

export function profileReadMatches({userId,sessionId},headers){
 return typeof userId==="string"&&!!userId&&typeof sessionId==="string"&&!!sessionId&&
   headers.get("x-kevser-member")===userId&&headers.get("x-kevser-session")===sessionId;
}
export function profileReadFailure(status=503){
 const error=status===409?"Oturum değişti. Profili yeniden açın.":
   status===401?"Giriş yapılmamış.":"Profil yüklenemedi. Lütfen tekrar deneyin.";
 return Response.json({success:false,error},{status,headers:{"Cache-Control":"private, no-store"}});
}
