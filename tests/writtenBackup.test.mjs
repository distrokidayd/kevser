import test from "node:test";
import assert from "node:assert/strict";
import {exportWritten,importWritten,readWritten,writtenList} from "../app/lib/writtenDrafts.mjs";
const form={kind:"Diğer",otherKind:"Eleştiri",title:"Gül",body:"باغ\n".repeat(4000),summary:"Sabah",language:"Türkçe",scope:"one",section:"",ranges:[["6","16"],["54","65"]],links:["246-en"]};
const sample=exportWritten("246-fa",{...form,userId:"never",score:99,time:1});
function temp(){
 const m=new Map();
 return {get length(){return m.size},key:i=>[...m.keys()][i],getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
}
test("Yedek başlık, aralık, dil ve metni korur, kullanıcı veya oy taşımaz",()=>{
 const storage=temp();
 assert.deepEqual(JSON.parse(sample).draft,form);
 const load=()=>importWritten(storage,"new","246-fa",sample,["246-en"]);
 const a=load(),b=load();
 assert.notEqual(a,b);
 assert.equal(writtenList(storage,"new","246-fa").length,2);
 const {time,...rest}=readWritten(storage,"new","246-fa",a,["246-en"]);
 assert.deepEqual(rest,form);
 assert.equal(readWritten(storage,"another","246-fa",a,["246-en"]),null);
});
test("Hatalı, başka baskıya ait ve katalog dışı dosyalarda yazma yapılmaz",()=>{
 const storage=temp();
 const load=(raw,edition="246-fa",allowed=["246-en"])=>importWritten(storage,"member",edition,raw,allowed);
 assert.throws(()=>load("broken"));
 assert.throws(()=>load("{}"));
 assert.throws(()=>load(sample,"1497-en"));
 assert.throws(()=>load(sample,"246-fa",[]));
 assert.throws(()=>load(sample.replace('"246-en"','"246-fa"'),"246-fa",["246-fa"]));
 assert.throws(()=>load(sample.replace('"6"','"bad"')));
 assert.throws(()=>load(sample.replace('"Diğer"','"Other"')));
 assert.equal(storage.length,0);
});
test("Eksik yazı taslağı da başka tarayıcıda düzenlenebilir",()=>{
 const storage=temp();
 const draft={...form,scope:"other",section:"Chapter IV",ranges:[],title:"",body:"henüz bitmedi"};
 const id=importWritten(storage,"member","246-fa",exportWritten("246-fa",draft),["246-en"]);
 assert.equal(readWritten(storage,"member","246-fa",id,["246-en"]).section,"Chapter IV");
});