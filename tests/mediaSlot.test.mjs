import test from "node:test";
import assert from "node:assert/strict";
import {slotKey,mediaRow} from "../app/lib/mediaSlot.mjs";
test("Media keys isolate accounts, editions and recording modes",()=>{
 assert.equal(new Set([slotKey("a","1-fa",1),slotKey("b","1-fa",1),slotKey("a","1-tr",1),slotKey("a","1-fa",2)]).size,4);
 assert.throws(()=>slotKey("","1-fa",1));
 assert.throws(()=>slotKey("a","1-fa",0));
});
const fields={title:"Gül",summary:"",kind:"Şerh",otherKind:"",language:"Türkçe",scope:"one",section:"",ranges:[["6","16"]],body:"yazı",links:["1-fa"]};
const sample=(name,type)=>({fields,name,blob:new Blob(["abc"],{type})});
test("Recorder blobs and slides retain their data without text or linked books",async()=>{
 for(const [tab,input] of [[1,sample("a.webm","video/webm;codecs=vp8")],[2,sample("a.webm","audio/webm;codecs=opus")],[1,sample("a.PPTX","")]]){
   const result=mediaRow(tab,structuredClone(mediaRow(tab,input)));
   assert.equal(await result.blob.text(),"abc");
   assert.deepEqual(result.fields.ranges,fields.ranges);
   assert.ok(!("links" in result.fields||"body" in result.fields));
 }
});
test("Reject incompatible, empty and active document uploads",()=>{
 for(const input of [sample("a.webm","video/webm"),sample("b.mp3","text/html"),sample("a.svg",""),{...sample("a.wav",""),blob:new Blob()}])assert.throws(()=>mediaRow(2,input));
});
