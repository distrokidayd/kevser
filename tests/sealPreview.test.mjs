import test from "node:test";
import assert from "node:assert/strict";
import {samples,tryCopy,previewSealsOnly,blockPreviewWrite} from "../app/lib/sealPreview.mjs";
test("Ortak önizleme okuma isteklerini geçirir, başvuru ve karar yazmaz",()=>{
 const env={VERCEL_ENV:"preview"};
 for(const path of ["publisher/apply","admin/update-agreement","admin/review-publisher","admin/resolve-appeal","report-content","create-appeal","vote-report","unknown"]){
   assert.equal(blockPreviewWrite(env,"POST","/api/"+path),true);
   assert.equal(blockPreviewWrite(env,"GET","/api/"+path),false);
   assert.equal(blockPreviewWrite({VERCEL_ENV:"production"},"POST","/api/"+path),false);
 }
 for(const path of ["get-discussions","get-contributions","check-user-book","get-contribution-translation"]){
   assert.equal(blockPreviewWrite(env,"POST","/api/"+path),false);
   assert.equal(blockPreviewWrite(env,"DELETE","/api/"+path),true);
 }
 const ref="a".repeat(20);
 assert.equal(blockPreviewWrite({...env,KEVSER_TEST_SUPABASE_REF:ref,NEXT_PUBLIC_SUPABASE_URL:"https://"+ref+".supabase.co"},"POST","/api/report-content"),false);
});
import {readFileSync} from "node:fs";

test("Deneme mühürleri baskıya özeldir ve yanlış esere eklenmez",()=>{
 const catalog=readFileSync("supabase/migrations/20261204_classic_library.sql","utf8");
 for(const {work,lang} of samples)assert.ok(catalog.includes("('"+work+"-"+lang+"','"+work+"','"+lang+"'"));
 const [grc,en,fa]=samples;
 const first=tryCopy([],grc,"1497").copies;
 assert.deepEqual(first,[grc]);
 assert.equal(tryCopy(first,fa,"1497").copies,first);
 assert.equal(tryCopy(first,grc,"1497").copies,first);
 assert.deepEqual(tryCopy(first,en,"1497").copies,[grc,en]);
 assert.deepEqual(tryCopy(first,fa).copies,[grc,fa]);
});
test("Önizlemede yalnız ayrı ve açıkça yapılandırılmış test projesine mühür yazılabilir",()=>{
 const env={VERCEL_ENV:"preview"};
 assert.equal(previewSealsOnly(env),true);
 for(const ref of ["idbtkptovzwwcepoymaf","a".repeat(20)]){
   env.KEVSER_TEST_SUPABASE_REF=ref;
   assert.equal(previewSealsOnly(env),true);
   env.NEXT_PUBLIC_SUPABASE_URL="https://"+ref+".supabase.co";
   assert.equal(previewSealsOnly(env),ref!=="a".repeat(20));
 }
 assert.equal(previewSealsOnly({VERCEL_ENV:"production"}),false);
});

import {trialUrl,trialCopies,trialWeight} from "../app/lib/sealPreview.mjs";
import {cast,newDay} from "../app/lib/voteDemo.mjs";
test("Örnek kitaplıktan oylamaya yalnızca seçili baskılar geçer",()=>{
 for(let mask=0;mask<8;mask++){
  const selected=samples.filter((_,i)=>mask&(1<<i));
  const link=new URL(trialUrl([...selected,{work:"private",lang:"hidden"}]),"https://example.org");
  assert.equal(link.href.includes("private"),false);
  const copies=trialCopies(link.searchParams.get("ornek"));
  assert.deepEqual(copies,selected);
  const first=trialWeight(copies,"1497"),second=trialWeight(copies,"246");
  assert.equal(first.count,Number(!!(mask&1))+Number(!!(mask&2)));
  const state=cast(cast(newDay(),"devlet",first.factor,70),"rubailer",second.factor,-70);
  assert.equal(state.votes.devlet.score,mask&3?280:70);
  assert.equal(state.votes.rubailer.score,mask&4?-280:-70);
  assert.deepEqual([state.positive,state.negative],[30,30]);
 }
 assert.deepEqual(trialCopies("1497-en,1497-en,246-other"),[samples[1]]);
 assert.deepEqual(trialCopies(["1497-en"]),[]);
});

import {catalogAccess} from "../app/lib/sealPreview.mjs";
test("Katalog izni başvuru listesinden bağımsızdır ve yalnız eşleşen önizleme yöneticisine açılır",()=>{
 const ref="bkrywohaiusdzdiljadp";
 const env={VERCEL_ENV:"preview",ADMIN_USER_ID:"admin",KEVSER_TEST_SUPABASE_REF:ref,NEXT_PUBLIC_SUPABASE_URL:"https://"+ref+".supabase.co"};
 const session={userId:"admin",sessionId:"current"};
 const h=new Headers({"x-kevser-member":"admin","x-kevser-session":"current"});
 assert.equal(catalogAccess(env,session,h),true);
 for(const patch of [{VERCEL_ENV:"production"},{ADMIN_USER_ID:"other"},{NEXT_PUBLIC_SUPABASE_URL:""},{KEVSER_TEST_SUPABASE_REF:"other"}])
   assert.equal(catalogAccess({...env,...patch},session,h),false);
 for(const patch of [{sessionId:"old"},{userId:"other"},{sessionId:null},{userId:null}])
   assert.equal(catalogAccess(env,{...session,...patch},h),false);
 for(const key of h.keys()){
   const missing=new Headers(h);missing.delete(key);
   assert.equal(catalogAccess(env,session,missing),false);
 }
});
