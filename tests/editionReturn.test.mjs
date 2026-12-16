import {test} from "node:test";
import assert from "node:assert/strict";
import {editionReturn,selectionMessage} from "../app/lib/editionReturn.mjs";
import {mergeTrial} from "../app/lib/classicTrial.mjs";

test("Devlet için oturum dönüşünde arayüz ve baskı dilleri ayrı kalır",()=>{
  for(const language of ["grc","en"]){
    const path="/tr/books/platon/devlet/"+language;
    assert.equal(editionReturn(path),path+"?islem=kitaplik#baski-secimi");
  }
});

test("Giriş kendi başına bir baskı eklemez, bekleyen baskı tekrar istenmez",()=>{
  const catalog=[{id:"1497-grc",price_kurus:0},{id:"1497-en",price_kurus:1000}];
  assert.deepEqual(mergeTrial([],catalog,[]),[]);
  for(const edition of catalog){
    const paid=edition.price_kurus>0;
    assert.match(selectionMessage({paid}),paid?/ödeme yapılmaz/:/ücretsiz/);
    const [item]=mergeTrial([],catalog,[edition.id]);
    const message=selectionMessage({owned:item.status==="owned",pending:item.status==="pending",paid});
    assert.match(message,paid?/satın alınmayı bekliyor/:/zaten kitaplığınızda/);
  }
  assert.match(selectionMessage({loading:true}),/kontrol ediliyor/);
  assert.match(selectionMessage({error:true}),/kontrol edilemedi/);
});
