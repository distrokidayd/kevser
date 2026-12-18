import test from "node:test";
import assert from "node:assert/strict";
import {paragraphChanged,discardParagraph} from "../app/lib/studioEdit.mjs";

const parts=[{value:"Bir "},{value:"gül"}];
test("Paragrafı ilk haline döndürmek uyarı oluşturmaz",()=>{
 const dirty={current:true};
 assert.ok(discardParagraph(parts,["Bir ","gül"],false,dirty,()=>assert.fail()));
 assert.equal(dirty.current,false);
});
test("Vazgeçmeyi reddeden üyenin düzeltmesi korunur",()=>{
 const dirty={current:true},values=["Bir ","bülbül"];
 assert.ok(paragraphChanged(parts,values));
 assert.equal(discardParagraph(parts,values,false,dirty,()=>false),false);
 assert.equal(dirty.current,true);
 assert.equal(values[1],"bülbül");
});
test("Paragraftan vazgeçmek önceki başlık veya bölüm değişikliklerini temizlemez",()=>{
 for(const applied of [true,false]){
   const dirty={current:true};
   assert.ok(discardParagraph(parts,["İki ","gül"],applied,dirty,()=>true));
   assert.equal(dirty.current,applied);
   assert.equal(parts[0].value,"Bir ");
 }
});
