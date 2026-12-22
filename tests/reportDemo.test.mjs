import test from "node:test";
import assert from "node:assert/strict";
import {initial,act,view} from "../app/[lang]/inceleme-denemesi/scenario.mjs";
const run=(...steps)=>steps.reduce((s,type)=>act(s,{type,reason:"Gerekçe"}),initial);
test("Yanıt sahibi iki ayrı onaydan sonra itiraz edebilir",()=>{
 let s={...initial,reply:true};
 for(const type of ["approve","approve"])s=act(s,{type});
 assert.equal(view(s).kind,"Yanıt");
 assert.equal(view(s).step,"appeal");
 assert.equal(view(s).visible,false);
 s=act(s,{type:"appeal",reason:"Yanıt gerekçesi"});
 assert.equal(view(s).step,"resolve");
 assert.equal(view(act(s,{type:"accept"})).visible,true);
 assert.equal(view(act(s,{type:"deny"})).visible,false);
});
test("Ayrı oylar üçüncü yayıncıya gider, iki ret dosyayı kapatır",()=>{
  assert.equal(view(run("reject","approve")).reviewer,"Yayıncı 3");
  const r=view(run("reject","approve","reject"));
  assert.equal(r.step,"finished");
  assert.equal(r.visible,true);
});
test("Süre dolduktan sonra itiraz alınmaz",()=>{
  const expired=run("approve","approve","expire");
  assert.equal(view(expired).expired,true);
  assert.equal(act(expired,{type:"appeal",reason:"geç"}),expired);
  assert.equal(view(expired).visible,false);
});
test("İtiraz gerekçesi, iki yönetici kararı ve sıfırlama",()=>{
  const s=run("approve","approve");
  assert.equal(act(s,{type:"appeal",reason:" "}),s);
  const pending=act(s,{type:"appeal",reason:"İtiraz"});
  assert.equal(view(pending).appeal.reason,"İtiraz");
  for(const type of ["accept","deny"]){
    const result=act(pending,{type});
    assert.equal(view(result).visible,type==="accept");
    assert.equal(view(result).step,"finished");
    assert.equal(act(result,{type:"reset"}),initial);
  }
});
