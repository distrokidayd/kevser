import test from "node:test";
import assert from "node:assert/strict";
import {saveWritten,writtenIndex,writtenTarget,readWritten} from "../app/lib/writtenDrafts.mjs";
import {librarySearch} from "../app/lib/librarySearch.mjs";
import {readFileSync} from "node:fs";
const data=file=>JSON.parse(readFileSync(new URL("../app/lib/"+file+".json",import.meta.url),"utf8"));
const catalog=data("klasikler"),samples=data("popularSamples");
function setup(){
 const m=new Map();
 const storage={get length(){return m.size},key:i=>[...m.keys()][i],getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
 const draft={kind:"Diğer",otherKind:"Dize",body:"uzun ".repeat(3000),title:"Gülün ömrü",summary:"",language:"Türkçe",scope:"one",section:"",ranges:[["6","16"],["54","65"]],links:[]};
 return {storage,save:(user,id)=>saveWritten(storage,user,id,draft,[])};
}
test("Sürüm ve arama baskı dili ve üyeye bağlıdır",()=>{
 const {storage,save}=setup();
 const id=save("a","246-fa");
 save("a","246-en");save("aa","246-fa");save("b","246-fa");
 const rows=writtenIndex(storage,"a",catalog);
 assert.equal(rows.length,2);
 const selected=librarySearch([],[],catalog,{},"Gülün ömrü","fa",[],[],rows).comments;
 assert.equal(selected.length,1);
 assert.equal(selected[0].version,id);
 assert.equal(selected[0].section,"6–16, 54–65");
 assert.equal(selected[0].kind,"Dize");
 assert.equal(readWritten(storage,"a",selected[0].edition,id,[]).body.length,15000);
 assert.equal(readWritten(storage,"a","246-en",id,[]),null);
 assert.equal(writtenTarget("#yazi-surumu-"+id),id);
 for(const hash of ["#taslak-"+id,"#katki-taslak-"+id,"#oy-"+id,"#muhur-ekle","#yazi-surumu-"+id+"a"])assert.equal(writtenTarget(hash),null);
});
test("Popüler örnek rotası sadece etkin katalogdan gelir",()=>{
 const {storage,save}=setup();
 save("a","popular-kiyida-bir-ev-tr");
 save("a","popular-../atak-tr");
 save("a","999999999-fa");
 assert.equal(writtenIndex(storage,"a",catalog).length,0);
 const rows=writtenIndex(storage,"a",catalog,samples);
 assert.equal(rows.length,1);
 assert.equal(rows[0].popularPath,"/tr/books/ekin-tuna/kiyida-bir-ev/tr");
 assert.deepEqual(writtenIndex(storage,null,catalog,samples),[]);
});

import {catalogRows} from "../app/lib/catalogDraft.mjs";
test("Yönetim ve yazı taslağı aynı dildeki örnek baskıyı bulur",()=>{
 const {storage,save}=setup();
 const rows=[samples[1],[...samples[1],"en"]];
 const ids=catalogRows([],[],rows).map(r=>r.id);
 assert.equal(new Set(ids).size,2);
 for(const id of ids)save("a",id);
 const drafts=writtenIndex(storage,"a",[],rows);
 assert.equal(drafts.length,2);
 for(const row of drafts)assert.equal(row.popularPath,"/tr/books/ekin-tuna/kiyida-bir-ev/"+row.language);
});
