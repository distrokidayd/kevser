import test from "node:test";
import assert from "node:assert/strict";
import {exportCommentVersion,saveComment,commentDrafts,removeComment,commentIndex} from "../app/lib/commentDrafts.mjs";
import {contributionText} from "../app/lib/passageDraft.mjs";
import {librarySearch} from "../app/lib/librarySearch.mjs";
function storage(){
 const map=new Map();
 return {get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
}
const draft={edition:"1497-en",kind:"Şerh",text:"Açıklama",passage:{section:"VII",quote:"Mağara",edition:"1497-en"}};
test("Alıntılı taslak kişinin hesabında, yalnız doğru baskıda açılır",()=>{
 const s=storage();
 const id=saveComment(s,"a",draft);
 assert.equal(saveComment(s,"a",draft),id);
 assert.equal(commentDrafts(s,"a","1497-grc").length,0);
 assert.equal(commentDrafts(s,"b").length,0);
 assert.equal(commentDrafts(s,null).length,0);
 removeComment(s,"b","1497-en",id);
 removeComment(s,"a","1497-grc",id);
 assert.deepEqual(commentDrafts(s,"a")[0].passage,draft.passage);
 assert.throws(()=>saveComment(s,"a",{...draft,edition:"246-fa"}));
 saveComment(s,"a",{...draft,text:"İkinci sürüm"});
 assert.equal(commentDrafts(s,"a").length,2);
 removeComment(s,"a","1497-en",id);
 assert.equal(commentDrafts(s,"a")[0].text,"İkinci sürüm");
});
test("Kitaplık araması doğru sürümü gösterir ve alıntısız makale türü korunur",()=>{
 const s=storage(),books=[{id:"1497",title:"Devlet",author:"Platon"}];
 const id=saveComment(s,"a",{...draft,kind:"Makale",passage:null});
 const rows=commentIndex(s,"a",books);
 const result=librarySearch([],[],books,{},"platon","en",[],[],rows);
 assert.equal(result.comments[0].version,id);
 assert.equal(result.drafts.length,0);
 assert.equal(result.comments[0].kind,"Makale");
 assert.equal(contributionText(null,"Makale","Deneme"),"Deneme");
 assert.equal(contributionText(null,"Yorum","Deneme"),"Deneme");
});

import {commentFile,readCommentFile,kinds} from "../app/lib/commentDrafts.mjs";
test("Katkı dosyası dört türü ve alıntıyı taşır, hesap bilgilerini dışarıda bırakır",()=>{
 for(const kind of kinds){
  const input={...draft,kind,text:"Şerh\nالعربية · λόγος"};
  const data=commentFile({...input,member:"secret",passage:{...draft.passage,token:"secret"}});
  assert.equal(data.includes("secret"),false);
  assert.deepEqual(readCommentFile(data,input.edition),input);
  assert.throws(()=>readCommentFile(data,"1497-grc"),/başka bir baskı/);
  assert.throws(()=>readCommentFile(data,"246-fa"),/başka bir baskı/);
 }
 const plain={...draft,passage:null};
 assert.deepEqual(readCommentFile(commentFile(plain),plain.edition),plain);
});
test("Bozuk, farklı sürümdeki veya yanlış alıntı içeren katkı dosyası reddedilir",()=>{
 const valid=JSON.parse(commentFile(draft));
 for(const change of [{format:"other"},{kind:"?"},{text:"x".repeat(5001)},{passage:{...draft.passage,edition:"246-fa"}},{text:"",passage:null}]){
   assert.throws(()=>readCommentFile(JSON.stringify({...valid,...change}),draft.edition));
 }
 assert.throws(()=>readCommentFile("!",draft.edition));
});

test("Kitaplıkta kısa yorum yedeği eski editörde alıntısıyla açılır",()=>{
 const s=storage();
 for(const row of [draft,{...draft,text:""},{...draft,passage:null}]){
   const id=saveComment(s,"private-member",row);
   const backup=()=>exportCommentVersion(s,"private-member",row.edition,id);
   assert.deepEqual(readCommentFile(backup(),row.edition),row);
   assert.ok(!backup().includes("private-member"));
   assert.throws(()=>exportCommentVersion(s,"other",row.edition,id));
   assert.throws(()=>exportCommentVersion(s,"private-member","1497-en-b",id));
   assert.throws(()=>readCommentFile(backup(),"1497-grc"));
   removeComment(s,"private-member",row.edition,id);
   assert.throws(backup);
 }
});
