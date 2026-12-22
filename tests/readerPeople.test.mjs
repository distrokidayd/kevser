import test from "node:test";
import assert from "node:assert/strict";
import {readerPeople} from "../app/lib/readerPeople.mjs";

const source="11111111-1111-4111-8111-111111111111";
const edition={id:"246-en",work_id:"246",language:"en",is_original:false};
const input={person:"a",name:"Okur",author:"Yazar",edition};
test("Tek hesap için tüm roller ve ayrı kitap takibi korunur",()=>{
 const rows=readerPeople({...input,credits:{author:{member:"a"},translator:{member:"a",source}}});
 assert.equal(rows.length,1);
 assert.deepEqual(rows[0].labels.map(x=>x.role),["contributor","author","translator"]);
 assert.equal(rows[0].source,source);
 assert.equal(rows[0].booksBy,input.author);
});
test("Aynı görünen ad doğrulanmamış kişileri birleştirmez",()=>{
 const rows=readerPeople({...input,name:input.author,source});
 assert.deepEqual(rows.map(x=>x.member),["a",null,null]);
 assert.deepEqual(rows.map(x=>x.source),[source,null,null]);
 assert.equal(rows[1].booksBy,input.author);
});
test("Profil bağlantısı başka hesaba taşınmaz, özgün baskı çevirmen göstermez",()=>{
 const credits={author:{member:"b",source},translator:{member:"a",source}};
 const rows=readerPeople({...input,credits,source:"invalid",edition:{...edition,is_original:true}});
 assert.deepEqual(rows.map(x=>x.source),[null,source]);
 assert.deepEqual(rows.map(x=>x.member),["a","b"]);
 assert.equal(readerPeople({person:"Siz"}).length,0);
});

import {editionMembers} from "../app/lib/editionMembers.mjs";
test("Doğrulanmış baskıda açık Suhuf görünür, gizli hesap eski bağlantıya dönmez",async()=>{
 const ref="abcdefghijklmnopqrst";
 const env={VERCEL_ENV:"preview",KEVSER_SUHUF:"enabled",KEVSER_TEST_SUPABASE_REF:ref,NEXT_PUBLIC_SUPABASE_URL:"https://"+ref+".supabase.co"};
 const db={from(table){return {select(){return this},eq(){return table==="suhuf_pages"?this:{data:[
   {edition_id:"246-en",credit_role:"author",credited_name:"Yazar",member_id:"b",profile_source:source},
   {edition_id:"246-en",credit_role:"translator",credited_name:"Edward Fitzgerald",member_id:"c"}
 ]}},in(){return {data:[{member:"b",visible:false,handle:"hidden"},{member:"c",visible:true,handle:"reader"}]}}}}};
 const credits=await editionMembers(db,edition,{id:"246",author:"Yazar"},env);
 const rows=readerPeople({...input,credits});
 assert.equal(rows[1].handle,null);
 assert.equal(rows[1].source,null);
 assert.equal(rows[2].handle,"reader");
});

import {creditedWorks,profileWorks} from "../app/lib/editionMembers.mjs";
test("Eserlerim yalnız doğrulanan baskıları toplar ve kitap gizlenince bütün rolleri kaldırır",async()=>{
 const catalog=[{id:"246",title:"Rubailer",author:"Ömer Hayyam"}];
 const row={credit_role:"author",credited_name:"Ömer Hayyam",member_id:"secret",classic_editions:{...edition,book_id:source}};
 const rows=[row,{...row,credited_name:"başkası"},{...row,credit_role:"translator",credited_name:"Edward Fitzgerald"}];
 const works=creditedWorks(rows,catalog);
 assert.equal(works.length,1);
 assert.deepEqual(works[0].editions.map(e=>e.role),["Yazar","Çevirmen"]);
 assert.ok(!JSON.stringify(works).includes("secret"));
 assert.deepEqual(creditedWorks(rows,catalog,["w-"+source]),[]);
 const db={from(){return this},select(){return this},eq(){return this},maybeSingle(){return {data:{member:"u",tabs:["posts"],hidden:[]}}}};
 assert.deepEqual(await profileWorks(db,catalog,{handle:"okur",revision:1}),[]);
});
