import test from "node:test";
import assert from "node:assert/strict";
import {readerSetup} from "../app/lib/readerSetup.mjs";

const ref="bkrywohaiusdzdiljadp";
const env={VERCEL_ENV:"preview",KEVSER_TEST_SUPABASE_REF:ref,NEXT_PUBLIC_SUPABASE_URL:"https://"+ref+".supabase.co",
 KEVSER_PREVIEW_SECRET_KEY:"fake-private-value",KEVSER_READER_RELATIONS:"enabled",KEVSER_READER_MESSAGES:"enabled",KEVSER_BOOK_ROOMS:"enabled"};
const flags=overrides=>readerSetup({...env,...overrides}).rows.map(([,on])=>on);
test("Yönetim özeti yalnızca ayar durumunu taşır",()=>{
 assert.deepEqual(flags({}),[true,true,true,true]);
 assert.doesNotMatch(JSON.stringify(readerSetup(env)),/fake-private-value|supabase\.co|bkrywohai/);
 assert.deepEqual(flags({NEXT_PUBLIC_SUPABASE_URL:""}),[false,false,false,false]);
 assert.deepEqual(flags({KEVSER_READER_RELATIONS:"disabled"}),[true,true,false,false]);
});
test("Canlı ortamda özel yazışma ayarla açılamaz",()=>{
 assert.deepEqual(flags({VERCEL_ENV:"production",SUPABASE_SERVICE_ROLE_KEY:"fake",KEVSER_BOOK_ROOMS:undefined}),[true,true,true,false]);
 assert.deepEqual(flags({VERCEL_ENV:"production",KEVSER_BOOK_ROOMS:"disabled"}),[false,false,true,false]);
});
