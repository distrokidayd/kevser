import test from "node:test";
import assert from "node:assert/strict";
import {selectionDemo} from "../app/lib/selectionDemo.mjs";
test("Overall score qualifies a contribution without raising its rank",()=>{
 assert.equal(selectionDemo(10,289).count,39);
 assert.equal(selectionDemo(10,289).selected.length,0);
 for(const net of [290,390]){
   const demo=selectionDemo(10,net);
   assert.equal(demo.count,40);
   assert.equal(demo.selected.length,20);
   assert.equal(demo.included,false);
 }
});
test("Main score wins ties by date and negative reply totals stay hidden",()=>{
 assert.equal(selectionDemo(200,0).included,true);
 assert.equal(selectionDemo(210,-90).sample.display,"--");
 assert.equal(selectionDemo(210,-90).included,true);
 assert.equal(selectionDemo(210,390).count,40);
});

test("Örnek eşik değişimleri günlük oyları ve gerçek ayarları kullanmadan hesaplanır",()=>{
 const strict=selectionDemo(10,390,{minimumMain:201,minimumOverall:400});
 assert.equal(strict.count,1);
 assert.equal(strict.remaining,39);
 assert.equal(strict.eligible,true);
 assert.equal(strict.selected.length,0);
 const all=selectionDemo(10,390,{minimumMain:0,minimumOverall:300});
 assert.equal(all.count,90);
 assert.equal(all.selected.length,20);
 assert.equal(all.included,false);
 assert.equal(all.remaining,0);
 assert.equal(selectionDemo(10,390).count,40);
});

import {policyForm,matchesSelectionSession,watchSelectionReview} from "../app/lib/roundImpact.mjs";
test("Yönetici onayı oturum ve sayfa değişiminde yeniden alınır",()=>{
 const headers=new Headers({"x-kevser-session":"session-a"});
 assert.ok(matchesSelectionSession(headers,"session-a"));
 assert.equal(matchesSelectionSession(headers,"session-b"),false);
 assert.equal(matchesSelectionSession(new Headers(),"session-a"),false);
 assert.equal(matchesSelectionSession(new Headers(),null),false);
 const win=new EventTarget(),doc=new EventTarget(),actions=[];
 const stop=watchSelectionReview(win,doc,()=>actions.push("clear"),()=>actions.push("reload"));
 win.dispatchEvent(new Event("pageshow"));
 doc.hidden=true;doc.dispatchEvent(new Event("visibilitychange"));
 assert.deepEqual(actions,["clear"]);
 const back=Object.assign(new Event("pageshow"),{persisted:true});
 win.dispatchEvent(back);
 stop();
 win.dispatchEvent(back);
 doc.dispatchEvent(new Event("visibilitychange"));
 assert.deepEqual(actions,["clear","clear","reload"]);
});

test("Eşik taslağı yalnız değiştirilen alanları korur ve çakışmaları ayırır",()=>{
 const policy={minimum_main:200,minimum_overall:300,removal_floor:-200};
 const draft={main:{value:"250",base:"200"},floor:{value:"",base:"-200"}};
 assert.deepEqual(policyForm(policy,draft).values,{main:"250",overall:"300",floor:""});
 const other={...policy,minimum_overall:380,minimum_main:225};
 const result=policyForm(other,draft);
 assert.deepEqual(result.values,{main:"250",overall:"380",floor:""});
 assert.deepEqual(result.conflicts,["main"]);
 assert.deepEqual(policyForm(other,result.pending).conflicts,["main"]);
 assert.deepEqual(policyForm(other,{...draft,main:{value:"250",base:"225"}}).conflicts,[]);
 assert.deepEqual(policyForm({...policy,minimum_main:250},draft).pending,{floor:draft.floor});
 assert.deepEqual(policyForm(policy,{}).values,policyForm(policy,{}).saved);
});

import {canConfirmRound} from "../app/lib/roundImpact.mjs";
test("Baskı onayı yalnız istenen kitabın tam ve sürümlü seçimine açılır",()=>{
 const round={version:"review",edition:2,remaining:0,places:20,selected:Array.from({length:20},(_,id)=>({id}))};
 const snapshot={selected:"rubailer",readOnly:false,round:{...round,policyVersion:"v1",minimumMain:200,minimumOverall:300},policy:{changed_at:"v1",minimum_main:200,minimum_overall:300}};
 assert.equal(canConfirmRound(snapshot,""),true);
 assert.equal(canConfirmRound(snapshot,"rubailer"),true);
 assert.equal(canConfirmRound(snapshot,"devlet"),false);
 for(const value of [null,false,{...snapshot,policy:null},{...snapshot,readOnly:true},{...snapshot,round:null}])
   assert.equal(canConfirmRound(value,"rubailer"),false);
 for(const change of [{version:null},{edition:1},{remaining:1},{places:21},{selected:[]},{selected:round.selected.slice(1)}])
   assert.equal(canConfirmRound({...snapshot,round:{...snapshot.round,...change}},"rubailer"),false);
});

import {loadSelectionBook} from "../app/lib/roundImpact.mjs";
test("Kaldırılan kitap yerine başka bir baskı kendiliğinden açılmaz",async()=>{
 const books=[{slug:"devlet"},{slug:"rubailer"}];
 const seen=[];
 const read=slug=>{seen.push(slug);return {data:{selected:[],excluded:[]}}};
 assert.deepEqual(await loadSelectionBook(books,"eski",read),{selected:"eski",round:null,issue:"missing"});
 assert.equal((await loadSelectionBook([],"",read)).issue,"empty");
 assert.deepEqual(seen,[]);
 assert.equal((await loadSelectionBook(books,"",read)).selected,"devlet");
 assert.equal((await loadSelectionBook(books,"rubailer",read)).issue,null);
 assert.deepEqual(seen,["devlet","rubailer"]);
});
test("Yüklenemeyen seçim onaylanmaz ve diğer kitaplar erişilebilir kalır",async()=>{
 const books=[{slug:"a"},{slug:"b"}];
 for(const read of [()=>({data:null}),()=>({data:{}}),()=>({error:true,data:{selected:[],excluded:[]}}),()=>Promise.reject(Error())]){
   const result=await loadSelectionBook(books,"a",read);
   assert.equal(result.issue,"unavailable");
   assert.equal(result.round,null);
   assert.equal(canConfirmRound({...result,readOnly:false},"a"),false);
 }
 assert.equal((await loadSelectionBook(books,"b",()=>({data:{selected:[],excluded:[]}}))).issue,null);
});

test("Sekmeye dönünce onay yenilenmez, güncel seçim bir kez istenir",()=>{
 const win=new EventTarget(),doc=new EventTarget(),events=[];
 const stop=watchSelectionReview(win,doc,()=>events.push("reset"),()=>events.push("load"));
 for(const hidden of [false,true,false,false]){
   doc.hidden=hidden;doc.dispatchEvent(new Event("visibilitychange"));
 }
 assert.deepEqual(events,["reset","load"]);
 stop();
});
test("Farklı eşik sürümleri veya tekrarlı adaylar baskı onayı açamaz",()=>{
 const policy={changed_at:"v1",minimum_main:200,minimum_overall:300};
 const round={version:"book",edition:2,remaining:0,places:2,selected:[{id:"a"},{id:"b"}],
   policyVersion:"v1",minimumMain:200,minimumOverall:300};
 const check=patch=>canConfirmRound({selected:"book",readOnly:false,round:{...round,...patch},policy},"book");
 assert.equal(check({}),true);
 for(const patch of [{policyVersion:"v2"},{minimumMain:250},{minimumOverall:400},
   {selected:[{id:"a"},{id:"a"}]},{selected:[{id:"a"},{}]}])assert.equal(check(patch),false);
});
