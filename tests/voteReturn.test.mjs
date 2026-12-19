import test from "node:test";
import assert from "node:assert/strict";
import {voteReturnPath,voteTarget,sameVoter} from "../app/lib/voteReturn.mjs";

const id="00000000-0000-4000-a000-000000000001";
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
