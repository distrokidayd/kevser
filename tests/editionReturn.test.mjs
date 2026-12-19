import {test} from "node:test";
import assert from "node:assert/strict";
import {pinEdition,resolveEdition,editionReturn,selectionMessage} from "../app/lib/editionReturn.mjs";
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

test("Giriş ve kitaplık bağlantısı kaldırılmış varsayılan çevirinin yerine diğerini seçmez",()=>{
  const rows=["246-tr","246-tr-b"].map(id=>({id,work_id:"246",language:"tr"}));
  for(const row of rows){
    const base="/en/books/omerhayyam/rubailer/tr";
    const path=pinEdition(base+"?sekme=katkilar",row.id);
    const url=new URL(editionReturn(pinEdition(path,row.id)),"https://example.test");
    assert.equal(url.pathname,base);
    assert.equal(url.hash,"#baski-secimi");
    assert.equal(url.searchParams.get("sekme"),"katkilar");
    assert.equal(url.searchParams.get("islem"),"kitaplik");
    assert.deepEqual(url.searchParams.getAll("baski"),[row.id]);
    const selected=url.searchParams.get("baski");
    assert.equal(resolveEdition(rows,"246","tr",selected),row);
    assert.equal(resolveEdition(rows.filter(item=>item!==row),"246","tr",selected),undefined);
  }
});
