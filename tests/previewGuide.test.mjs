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
