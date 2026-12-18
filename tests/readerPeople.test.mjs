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
