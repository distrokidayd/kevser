import {databaseKey} from "../app/lib/previewKey.mjs";
const env=process.env;
if(env.VERCEL_ENV==="preview"&&(env.KEVSER_TEST_SUPABASE_REF||env.VERCEL_GIT_COMMIT_REF==="codex/secim-usulu-parsomen")){
 const key=databaseKey(env);
 const headers={apikey:key};
 if(key.startsWith("eyJ"))headers.Authorization="Bearer "+key;
 const result=await fetch(env.NEXT_PUBLIC_SUPABASE_URL+"/rest/v1/classic_editions?select=id&id=eq.1497-grc",{
   headers,redirect:"error",signal:AbortSignal.timeout(15000)
 });
 if(!result.ok||(await result.json())[0]?.id!=="1497-grc")throw Error("Preview catalog check failed: "+result.status);
 console.log("Kevser preview catalog verified");
}
