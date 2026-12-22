import test from "node:test";
import assert from "node:assert/strict";
import {guide} from "../app/lib/previewGuide.mjs";
const ref="b".repeat(20);
const env={VERCEL_ENV:"preview",KEVSER_TEST_SUPABASE_REF:ref,NEXT_PUBLIC_SUPABASE_URL:"https://"+ref+".supabase.co",KEVSER_SUHUF_IMPORT:"enabled",KEVSER_BOOK_ROOMS:"enabled"};
test("No guide in production or enabled writes on shared preview",()=>{
 assert.equal(guide({...env,VERCEL_ENV:"production"}),null);
 assert.equal(guide({...env,KEVSER_TEST_SUPABASE_REF:""}).features.some(([,on])=>on),false);
});
test("Import needs both switches, guide exposes no deployment identifiers",()=>{
 assert.equal(guide(env).features.at(-1)[1],false);
 const status=guide({...env,KEVSER_SUHUF:"enabled"});
 assert.equal(status.features.at(-1)[1],true);
 assert.equal(JSON.stringify(status).includes(ref),false);
});

test("Edition profiles require relations and no member feature is offered on a shared database",()=>{
 const switches={...env,KEVSER_EDITION_CREDITS:"enabled",KEVSER_PUBLISHER_REVIEW:"enabled",
   KEVSER_PUBLISHER_APPLY:"enabled",KEVSER_PUBLISHER_AGREEMENT:"enabled",KEVSER_WRITTEN_V2:"enabled",KEVSER_VOTE_HISTORY:"enabled"};
 const credits=e=>guide(e).features.find(([label])=>label.includes("çevirmen"))[1];
 assert.equal(credits(switches),false);
 const full={...switches,KEVSER_READER_RELATIONS:"enabled"};
 assert.equal(credits(full),true);
 assert.equal(guide(full).features.slice(0,6).every(([,on])=>on),true);
 assert.equal(guide({...full,NEXT_PUBLIC_SUPABASE_URL:""}).features.some(([,on])=>on),false);
});

test("Rehber eksik ve uyuşmayan test ortamlarını gizli değerleri göstermeden ayırır",()=>{
 const missing=guide({VERCEL_ENV:"preview"});
 const mismatch=guide({...env,NEXT_PUBLIC_SUPABASE_URL:"https://example.invalid"});
 assert.match(missing.message,/tanımlı değil/);
 assert.match(mismatch.message,/doğrulanamadı/);
 assert.ok(!JSON.stringify(mismatch).includes(ref));
 assert.ok(!JSON.stringify(mismatch).includes("example.invalid"));
 assert.equal(mismatch.features.some(([,on])=>on),false);
});

import {databaseKey} from "../app/lib/previewKey.mjs";
test("Kevser test connection never falls back to the shared key",()=>{
 const ref="bkrywohaiusdzdiljadp";
 const config={VERCEL_ENV:"preview",KEVSER_TEST_SUPABASE_REF:ref,NEXT_PUBLIC_SUPABASE_URL:"https://"+ref+".supabase.co",KEVSER_PREVIEW_SECRET_KEY:"preview",SUPABASE_SERVICE_ROLE_KEY:"shared"};
 assert.equal(databaseKey(config),"preview");
 assert.equal(databaseKey({...config,VERCEL_ENV:"production"}),"shared");
 for(const k of ["KEVSER_PREVIEW_SECRET_KEY","KEVSER_TEST_SUPABASE_REF","NEXT_PUBLIC_SUPABASE_URL"])
   assert.throws(()=>databaseKey({...config,[k]:undefined}));
 assert.throws(()=>databaseKey({...config,NEXT_PUBLIC_SUPABASE_URL:"https://example.org"}));
});

import {previewProfile} from "../app/lib/previewKey.mjs";
test("Test profiles keep the session subject but do not import name or email",()=>{
 const row=previewProfile("user_fixture","abcd1234-0000-4000-8000-000000000000");
 assert.deepEqual(row,{id:"user_fixture",email:null,username:"Deneme-abcd1234"});
 assert.equal(previewProfile(null,""),null);
 assert.equal(previewProfile(" ",""),null);
 assert.equal(previewProfile({id:"user_fixture",email:"a@example.invalid"},""),null);
});

import {explicitPreviewRequest} from "../app/lib/previewKey.mjs";
test("Preview profile creation requires an explicit request for the active session",()=>{
 const body={account:"test-a",action:"create-test-profile"};
 for(const [session,expected] of [["new","old"],["new",null],[null,null],["",""],["  ","  "],[undefined,undefined]])
   assert.equal(explicitPreviewRequest("test-a",body,session,expected),false);
 assert.equal(explicitPreviewRequest("test-a",body,"current","current"),true);
 for(const input of [null,{}, {account:"test-a"}, {...body,action:"other"}])
   assert.equal(explicitPreviewRequest("test-a",input,"current","current"),false);
 assert.equal(explicitPreviewRequest("test-b",body,"current","current"),false);
 assert.equal(explicitPreviewRequest(null,body,"current","current"),false);
});

import {needsTestProfile} from "../app/lib/sealPreview.mjs";
import {hasTestProfile} from "../app/lib/previewKey.mjs";
test("Isolated member writes require a test profile, including PATCH and deletion",()=>{
 for(const method of ["POST","PATCH","DELETE","PUT"])
  for(const path of ["vote-reply","classic-library","notifications","suhuf","admin/selection"])
   assert.equal(needsTestProfile(env,method,"/api/"+path,true),true);
 for(const path of ["create-profile","get-contributions","get-discussions"])
   assert.equal(needsTestProfile(env,"POST","/api/"+path,false),false);
 assert.equal(needsTestProfile(env,"POST","/api/suhuf-import",true),false);
 assert.equal(needsTestProfile(env,"POST","/api/suhuf-import",false),true);
 assert.equal(needsTestProfile({...env,VERCEL_ENV:"production"},"POST","/api/suhuf"),false);
});
test("Only the current test alias passes, with no fallback on failure",async()=>{
 const ref="bkrywohaiusdzdiljadp",id="user_Example",username="Deneme-1234abcd";
 const cfg={VERCEL_ENV:"preview",NEXT_PUBLIC_SUPABASE_URL:"https://"+ref+".supabase.co",KEVSER_TEST_SUPABASE_REF:ref,KEVSER_PREVIEW_SECRET_KEY:"fixture"};
 const data=rows=>async(url,options)=>{
   assert.equal(url.searchParams.get("id"),"eq."+id);
   assert.equal(url.searchParams.get("email"),"is.null");
   assert.equal(options.cache,"no-store");
   return Response.json(rows);
 };
 assert.equal(await hasTestProfile(cfg,id,data([{id,username}])),true);
 for(const rows of [[],[{id,username:"Real"}],[{id:"user_other",username}]])
   assert.equal(await hasTestProfile(cfg,id,data(rows)),false);
 assert.equal(await hasTestProfile(cfg,null,()=>assert.fail()),false);
 await assert.rejects(hasTestProfile(cfg,id,async()=>new Response(null,{status:503})));
});

import {previewProfileResponse} from "../app/lib/previewKey.mjs";
test("Profile badge and write checks agree and never expose contact details",()=>{
 const id="user_Example",row={id,email:null,username:"Deneme-abc12345",role:"user",extra:"private"};
 assert.equal(previewProfileResponse(null,id).previewStatus,"new");
 const view=previewProfileResponse(row,id);
 assert.equal(view.previewStatus,"ready");
 assert.equal("email" in view.profile||"extra" in view.profile,false);
 for(const patch of [{id:"user_Other"},{email:"fixture@example.invalid"},{email:undefined},{username:"Other"}]){
   assert.deepEqual(previewProfileResponse({...row,...patch},id),{profile:null,previewStatus:"ineligible"});
 }
});

import {profileReadMatches,profileReadFailure} from "../app/lib/previewKey.mjs";
test("Profil okuması üye değişimini ve aynı hesabın önceki oturumunu reddeder",()=>{
 const session={userId:"user_Test",sessionId:"session_new"};
 const headers=new Headers({"x-kevser-member":session.userId,"x-kevser-session":session.sessionId});
 assert.equal(profileReadMatches(session,headers),true);
 for(const changed of [{userId:"user_Other"},{sessionId:"session_old"},{userId:null},{sessionId:""}])
   assert.equal(profileReadMatches({...session,...changed},headers),false);
 assert.equal(profileReadMatches(session,new Headers()),false);
});
test("Profil hata yanıtı saklanmaz ve altyapı hata metinlerini döndürmez",async()=>{
 for(const status of [401,409,503]){
   const response=profileReadFailure(status);
   assert.equal(response.status,status);
   assert.equal(response.headers.get("cache-control"),"private, no-store");
   const body=await response.json();
   assert.deepEqual(Object.keys(body),["success","error"]);
   assert.equal(body.success,false);
   if(status===503)assert.equal(body.error,"Profil yüklenemedi. Lütfen tekrar deneyin.");
 }
});
