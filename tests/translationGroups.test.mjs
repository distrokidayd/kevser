import test from "node:test";
import assert from "node:assert/strict";
import {translationGroups} from "../app/lib/translationGroups.mjs";
const edition="1497-grc";
const base={edition,id:"one",source:"λόγος",section:"I",language:"Türkçe",translation:"Söz"};
test("Aynı bölüm ve kaynak yan yana gelir, başka eser ve eksik taslak karışmaz",()=>{
 const groups=translationGroups(edition,[base,{...base,id:"wrong",edition:"246-fa"},{...base,id:"two",section:"II"},{...base,id:"three",source:"ἄλλος"}],
 [{id:"draft",draft:{...base,source:" λόγος ".normalize("NFD"),translation:"Akıl"}},{id:"same",draft:{...base,translation:"Akıl"}},{id:"empty",draft:{...base,language:""}}]);
 assert.equal(groups.length,3);
 assert.deepEqual(groups[0].rows.map(r=>[r.id,r.local]),[["draft",true],["one",false]]);
 assert.equal(translationGroups(edition,[base])[0].rows.length,1);
});

import {studioTranslations,compareTranslations} from "../app/lib/translationGroups.mjs";
test("Stüdyoda karşılaştırma tek baskıya aittir, kişisel taslak ve ek alanlar alınmaz",async()=>{
 const ctrl=new AbortController();
 const request=async(url,opts)=>{
   assert.equal(url,"/api/book-translations?edition=1497-grc");
   assert.equal(opts.cache,"no-store");
   return {ok:true,json:async()=>({items:[{...base,private:"x"},{...base,id:"b",translation:"Sözcük"},{...base,id:"d",local:true},{...base,edition:"1497-en"}]})};
 };
 const groups=await studioTranslations(edition,false,ctrl.signal,request);
 assert.deepEqual(groups[0].rows.map(r=>r.id),["one","b"]);
 assert.equal("private" in groups[0].rows[0],false);
 assert.equal(compareTranslations(groups,"Türkçe","Sözcük")[0].rows.length,2);
 ctrl.abort();
 await assert.rejects(studioTranslations(edition,false,ctrl.signal,request));
});
test("Stüdyo denemesi ağ kullanmaz ve dil filtresi aynı kaynağı korur",async()=>{
 const groups=await studioTranslations("",true,new AbortController().signal,()=>assert.fail());
 assert.equal(compareTranslations(groups,"Türkçe","Şafak")[0].rows.length,2);
 assert.equal(compareTranslations(groups,"Français","Şafak").length,0);
 assert.equal(compareTranslations(groups,"Français","dawn")[0].rows.length,1);
});

import {comparisonPage} from "../app/lib/translationGroups.mjs";
test("Çeviri sayfaları aynı kaynağı bölmez, yenilenen listede seçilen öneriyi bulur",()=>{
 const groups=Array.from({length:13},(_,i)=>({rows:[{id:"a"+i},{id:"b"+i}]}));
 const first=comparisonPage(groups,null);
 assert.equal(first.rows.length,6);
 assert.equal(first.pages,3);
 assert.equal(first.previous,undefined);
 const second=comparisonPage(groups,first.next);
 assert.deepEqual(second.rows[0],groups[6]);
 assert.equal(second.previous,"a0");
 const last=comparisonPage(groups,second.next);
 assert.equal(last.rows.length,1);
 assert.equal(last.next,undefined);
 assert.equal(comparisonPage(groups.slice(1),second.next).page,1);
 assert.equal(comparisonPage(groups.slice(0,-1),second.next).missing,true);
 assert.equal(comparisonPage([],null).pages,0);
});

import {translationBatch} from "../app/lib/translationBatch.mjs";
import {readTranslations} from "../app/lib/translationGroups.mjs";
test("Bin satırı aşan önerilerde eşzamanlı kayıtlar, boş ara sayfa ve alan sınırı",async()=>{
 const stamp="2026-12-21T00:00:00.123456+00:00";
 const data=Array.from({length:1003},(_,i)=>({
   created_at:stamp,id:"00000000-0000-0000-0000-"+String(1003-i).padStart(12,"0"),
   content:i===0?"{":JSON.stringify({...base,extra:"hidden",edition:i<1000?"other":edition})
 }));
 const db={from(table){
   assert.equal(table,"contributions");
   let offset=0;
   const order=[],filters=[];
   return {
    select(){return this},eq(key,value){filters.push([key,value]);return this},
    order(key,options){order.push([key,options.ascending]);return this},
    or(value){
      const id=value.split("id.lt.")[1].slice(0,-1);
      assert.equal(value,"created_at.lt."+stamp+",and(created_at.eq."+stamp+",id.lt."+id+")");
      offset=data.findIndex(r=>r.id===id)+1;
      assert.ok(offset>0);
      return this;
    },
    limit(size){
      assert.deepEqual(order,[["created_at",false],["id",false]]);
      assert.deepEqual(filters,[["books.slug","example"],["type","translation"],["status","active"]]);
      return {data:data.slice(offset,offset+size)};
    }
   };
 }};
 assert.equal(await translationBatch(db,"example",edition,"wrong,or()"),null);
 const rows=await readTranslations(edition,new AbortController().signal,async url=>{
   const after=new URL(url,"https://example.invalid").searchParams.get("after");
   const batch=await translationBatch(db,"example",edition,after);
   assert.ok(batch.items.every(item=>!("extra" in item)));
   return {ok:true,json:async()=>batch};
 });
 assert.deepEqual(rows.map(r=>r.id),data.slice(1000).map(r=>r.id));
});
test("Yarım kalan veya tekrar eden sayfa tam sonuç gibi gösterilmez",async()=>{
 for(const broken of [true,false]){
   let count=0;
   await assert.rejects(readTranslations(edition,new AbortController().signal,async()=>{
     count++;
     return {ok:count===1||!broken,json:async()=>({items:[base],next:"repeat"})};
   }),broken?/translations/:/pagination/);
   assert.equal(count,2);
 }
});

test("Okur sayfasında dil süzgeci sayfalamadan önce uygulanır ve aynı kaynak bölünmez",()=>{
 const rows=Array.from({length:14},(_,i)=>({...base,id:"id"+i,section:String(i),language:i%2?"Türkçe":"English"}));
 const local=[{id:"mine",draft:{...base,section:"1"}}];
 const groups=translationGroups(edition,[...rows,{...base,id:"other",edition:"246-fa"}],local);
 const matches=compareTranslations(groups,"Türkçe","");
 const first=comparisonPage(matches,null),last=comparisonPage(matches,first.next);
 assert.equal(first.pages,2);
 assert.deepEqual(first.rows[0].rows.map(r=>r.id),["mine","id1"]);
 assert.deepEqual(last.rows.map(g=>g.section),["13"]);
 assert.equal(comparisonPage(matches,last.previous).page,0);
 assert.deepEqual(comparisonPage(translationGroups(edition,rows),first.next).rows.at(-1).rows.map(r=>r.id),["id13"]);
});

import {savedComparisonId} from "../app/lib/translationGroups.mjs";
test("Seçilen kayıt yinelenmişse görünen kopyanın sayfasını açar, kaydedilmemiş değişikliği eski sürümle karıştırmaz",()=>{
 const versions=Array.from({length:8},(_,i)=>({id:"v"+i,draft:{...base,section:"S"+i}}));
 versions.push({id:"older",draft:{...base,section:" S7 ",translation:"Söz ".normalize("NFD")}});
 const draft=versions.at(-1).draft;
 const target=savedComparisonId(versions,"older",draft);
 assert.equal(target,"v7");
 const page=comparisonPage(translationGroups(edition,[base],versions),target);
 assert.equal(page.page,1);
 assert.equal(page.missing,false);
 assert.equal(savedComparisonId(versions,"older",{...draft,translation:"yeni"}),null);
 assert.equal(savedComparisonId(versions,"missing",draft),null);
 assert.equal(savedComparisonId([{id:"x",draft:{...base,source:" "}}],"x",{...base,source:" "}),null);
});
