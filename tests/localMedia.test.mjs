import test from "node:test";
import assert from "node:assert/strict";
import {mediaKind,localSource} from "../app/lib/localMedia.mjs";
test("Yerel medya türleri ve desteklenmeyen dosyalar",()=>{
  for(const type of ["audio/mpeg","video/mp4","image/jpeg","video/webm","image/png"]){
    assert.equal(mediaKind({type,size:2}),type.split("/")[0]);
  }
  for(const file of [undefined,{size:0,type:"video/mp4"},{size:5,type:"text/html"},{size:1,type:"constructor"}]){
    assert.equal(mediaKind(file),null);
  }
});
test("Önizleme yalnızca yerel dosyayı açar ve bağlantıyı serbest bırakır",async()=>{
  const file=new Blob(["test"],{type:"audio/wav"});
  const source=localSource(file);
  assert.match(source.url,/^blob:/);
  assert.equal(await (await fetch(source.url)).text(),"test");
  source.release();
  await assert.rejects(fetch(source.url));
});
