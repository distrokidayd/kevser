import test from "node:test";
import assert from "node:assert/strict";
import {samples,tryCopy,previewSealsOnly} from "../app/lib/sealPreview.mjs";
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
