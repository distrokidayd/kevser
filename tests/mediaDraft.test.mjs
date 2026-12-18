import test from "node:test";
import assert from "node:assert/strict";
import {packMedia,unpackMedia} from "../app/lib/mediaDraft.mjs";
const fields={edition:"1497-grc",section:"7. bölüm",note:"Mağara, ışık ve gölgeler",description:"Ἑλληνική\nTürkçe"};
const bytes=new Uint8Array([0,251,128,17,0,255]);
test("Popüler kitapta medya taslağı yalnız aynı baskıda açılır",async()=>{
 const edition="popular-kiyida-bir-ev-tr";
 const blob=packMedia({...fields,edition,file:new File([bytes],"ses.mp3",{type:"audio/mpeg"})});
 assert.equal((await unpackMedia(blob,edition)).note,fields.note);
 await assert.rejects(unpackMedia(blob,"popular-sessiz-haritalar-tr"));
});
for(const type of ["video/mp4","audio/mpeg","image/png"]){
 test(type+" taslağında dosya, bölüm ve açıklama kayıpsız açılır",async()=>{
   const file=new File([bytes],"örnek."+type.split("/")[1],{type});
   const caption=type==="video/mp4"?new File(["WEBVTT\n\n00:00.000 --> 00:01.000\nÖrnek"],"örnek.vtt",{type:"text/vtt"}):null;
   const blob=packMedia({...fields,file,caption});
   const reopened=await unpackMedia(blob,fields.edition);
   assert.equal(reopened.file.type,type);
   assert.equal(reopened.file.name,file.name);
   assert.deepEqual(new Uint8Array(await reopened.file.arrayBuffer()),bytes);
   for(const k of ["section","note","description"])assert.equal(reopened[k],fields[k]);
   assert.equal(await reopened.caption?.text(),await caption?.text());
   await assert.rejects(unpackMedia(blob,"1497-en"),/başka/);
   await assert.rejects(unpackMedia(blob,"246-fa"),/başka/);
   await assert.rejects(unpackMedia(blob.slice(0,-1),fields.edition));
 });
}
test("Yanlış dosya ve geçersiz tür açılmaz",async()=>{
 await assert.rejects(unpackMedia(new Blob(["example"]),fields.edition));
 assert.throws(()=>packMedia({...fields,file:new File(["x"],"x",{type:"text/html"})}));
 assert.throws(()=>packMedia({...fields,file:new File(["x"],"x",{type:"audio/mpeg"}),caption:new Blob(["a"])}));
});
