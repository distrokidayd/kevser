import test from "node:test";
import assert from "node:assert/strict";
import {inbox,inboxSessionMatches} from "../app/lib/inbox.mjs";
const id="00000000-0000-4000-8000-000000000001";
function fixture(){
  const rows=[{user_id:"a",id,is_read:false},{user_id:"b",id:id.slice(0,-1)+"2",is_read:false}];
  const db={from(table){
    assert.equal(table,"user_notifications");
    let matches=rows,patch;
    return {select(){return this},eq(k,v){matches=matches.filter(r=>r[k]===v);return this},
      order(){return {data:matches}},update(values){patch=values;return this},
      maybeSingle(){return {data:matches.length?Object.assign(matches[0],patch):null}}};
  }};
  return {rows,db};
}
test("Üye yalnız kendi mesajlarını görür ve işaretler",async()=>{
  const {db,rows}=fixture();
  const read=(userId,id)=>inbox(db,userId,{method:"PATCH",json:async()=>({id,user_id:"a"})});
  assert.equal((await inbox(db,"a",{method:"GET"})).body.notifications.length,1);
  assert.equal((await read("b",id)).status,404);
  assert.equal(rows[0].is_read,false);
  assert.equal((await read("a",id)).status,200);
  assert.equal(rows[0].is_read,true);
  assert.equal(rows[1].is_read,false);
});
test("Giriş ve geçerli mesaj kimliği gerekir",async()=>{
  assert.equal((await inbox(null,null,{method:"GET"})).status,401);
  assert.equal((await inbox(null,"a",{method:"PATCH",json:async()=>({})})).status,400);
  assert.equal((await inbox(null,"a",{method:"DELETE"})).status,405);
});

test("Mesaj listesi ve okundu işlemi yalnız açık hesap ve oturuma aittir",()=>{
 const headers=new Headers({"x-kevser-member":"a","x-kevser-session":"s1"});
 assert.equal(inboxSessionMatches(headers,"a","s1"),true);
 assert.equal(inboxSessionMatches(headers,"b","s1"),false);
 assert.equal(inboxSessionMatches(headers,"a","s2"),false);
 assert.equal(inboxSessionMatches(new Headers(),"a","s1"),false);
 assert.equal(inboxSessionMatches(new Headers(),null,null),false);
});
