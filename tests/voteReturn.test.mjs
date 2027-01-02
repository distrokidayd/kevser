import test from "node:test";
import assert from "node:assert/strict";
import {voteReturnPath,voteTarget,sameVoter} from "../app/lib/voteReturn.mjs";

const id="00000000-0000-4000-a000-000000000001";
test("Yayınevi adresi yalnız aynı yayınevi ve kitap için giriş dönüşü olur",()=>{
 const book="b".repeat(32),edition="pub-"+id+"-"+book;
 const path="/tr/publishers/"+id+"/"+book;
 assert.equal(voteReturnPath(path,id,edition),path+"?sekme=katkilar#oy-"+id);
 for(const other of [path.replace(id,id.replace(/1$/,"2")),path.replace(book,"a".repeat(32)),path+"?a=b","/"+path,path+"/other"])
  assert.equal(voteReturnPath(other,id,edition),null);
 for(const invalid of [null,"246-tr",edition+"x",[edition]])assert.equal(voteReturnPath(path,id,invalid),null);
});
test("Giriş dönüşü aynı baskıdaki katkıyı işaretler ve oy tercihini taşımaz",()=>{
  for(const path of ["/tr/books/platon/devlet/en","/en/books/platon/devlet/grc","/books/omerhayyam/rubailer"]){
    const back=voteReturnPath(path,id);
    assert.equal(back,path+"?sekme=katkilar#oy-"+id);
    assert.equal(voteTarget(new URL(back,"https://example.org").hash),id);
  }
});
test("Dönüş yalnız kitap rotası ve tek katkı kimliği kabul eder",()=>{
  for(const path of ["//example.org","/tr/profile","/tr/books/a/b?sekme=x","/tr/books/../x"])
    assert.equal(voteReturnPath(path,id),null);
  for(const hash of ["#katki-yaz","#oy-demo","#oy-"+id+"&points=90","#katki-taslak-"+id])
    assert.equal(voteTarget(hash),null);
});
test("Aynı bakiyeye sahip başka bir üye açık oy penceresini devralamaz",()=>{
  const request={member:"a",contribution_id:id,value:70,expected:{factor:4,positive:100,negative:100}};
  assert.equal(sameVoter("a",request),true);
  assert.equal(sameVoter("b",request),false);
  assert.equal(sameVoter("a",{}),false);
  assert.equal(sameVoter(null,null),false);
});
test("Oylama dönüşü aynı dildeki diğer çeviriye geçmez",()=>{
 const path="/tr/books/omerhayyam/rubailer/tr";
 for(const edition of ["246-tr","246-tr-b"]){
   const back=voteReturnPath(path,id,edition);
   assert.equal(back,path+"?baski="+edition+"&sekme=katkilar#oy-"+id);
 }
 for(const bad of ["246-fa","246-tr&points=50","246-tr#fake",["246-tr"]])
   assert.equal(voteReturnPath(path,id,bad),null);
});
