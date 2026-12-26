import {test} from "node:test";
import assert from "node:assert/strict";
import {languageCode,readingPlan,verifiedReading,sourceLabel} from "../app/lib/readingLanguage.mjs";
const names={tr:"Türkçe",en:"English",fa:"فارسی",ar:"العربية",it:"Italiano"};
const row={id:"r",source_language:"Türkçe",content:"Gül",type:"commentary",status:"active"};
test("Native language comparisons accept codes and full language names",()=>{
 assert.deepEqual(readingPlan(row,"English",names),{source:"tr",to:"en",lookup:true});
 assert.equal(readingPlan({...row,source_language:"tr"},"Türkçe",names).lookup,false);
 assert.equal(languageCode("فارسی",names),"fa");
 assert.equal(languageCode("unknown",names),null);
 assert.equal(sourceLabel("tr"),"Türkçeden çevrildi");
});
test("Suggestions, suspended entries and media do not request text translation",()=>{
 for(const changes of [{type:"translation"},{type:"video"},{type:"audio"},{status:"suspended"},{content:" "}])
   assert.equal(readingPlan({...row,...changes},"English",names).lookup,false);
});
test("Only translations for this exact text, language and contribution are displayed",()=>{
 const t={target_language:"English",contribution_id:"r",translated_content:"Rose",original_content:"Gül"};
 assert.equal(verifiedReading(t,row,"English"),"Rose");
 for(const changes of [{original_content:"Gün"},{translated_content:" "},{target_language:"فارسی"},{contribution_id:"other"}])
   assert.equal(verifiedReading({...t,...changes},row,"English"),null);
});

import {readingActions,translationCreationEnabled} from "../app/lib/readingLanguage.mjs";
test("Deneme ve korumalı önizleme yalnız kayıtlı metni okur",()=>{
 for(const env of ["preview","development",undefined,""]){
   assert.equal(translationCreationEnabled(env),false);
   assert.deepEqual(readingActions(translationCreationEnabled(env),false),["get"]);
 }
 assert.deepEqual(readingActions(true,true),["get"]);
 assert.deepEqual(readingActions(undefined,false),["get"]);
});
test("Aynı içerik için kaynak dili değişen çeviri gösterilmez",()=>{
 const t={target_language:"English",contribution_id:"r",translated_content:"Rose",original_content:"Gül",source_language:"tr"};
 assert.equal(verifiedReading(t,row,"English",names),"Rose");
 assert.equal(verifiedReading(t,{...row,source_language:"فارسی"},"English",names),null);
 assert.equal(verifiedReading({...t,source_language:"auto"},{...row,source_language:null},"English",names),"Rose");
});

import {replyReading} from "../app/lib/readingLanguage.mjs";
import {visibleThread,rankedReplies,groupSeries} from "../app/lib/readerReplies.mjs";
test("Ana yanıt ve devam aynı metni taşısa da yalnız kendi çevirilerini gösterir",()=>{
 const reading={reply_id:"a",contribution_id:"main",root_reply_id:null,source_language:"tr",target_language:"en",
   original_content:"Gül",translated_content:"Rose"};
 const root={id:"a",status:"active",content:"Gül",reply_language:"tr"};
 const thread=visibleThread({contribution_id:"main",discussion_replies:[root,
   {...root,id:"b",root_reply_id:"a"},{...root,id:"c",status:"suspended"}]},null);
 assert.equal(thread.discussion_replies.length,2);
 const [a,b]=thread.discussion_replies;
 const second={...reading,reply_id:"b",root_reply_id:"a",translated_content:"Smile"};
 a.readings=b.readings=[reading,second];
 const [group]=groupSeries(rankedReplies([thread],"main"));
 const read=(r,target="English")=>replyReading(r,"main",target,names).text;
 assert.equal(read(group),"Rose");
 assert.equal(read(group.series[0]),"Smile");
 assert.equal(read(group,"Türkçe"),null);
 assert.equal(read(group,"فارسی"),null);
 assert.equal(replyReading(group,"other","English",names).text,null);
 for(const patch of [{media:"audio"},{withdrawn:true},{status:"suspended"},{content:"Yeni"},{language:"fa"},
   {root_reply_id:"wrong"},{readings:[reading,reading]},{readings:[{...reading,reply_id:undefined}]}])
   assert.equal(read({...group,...patch}),null);
});

import {withReplyReadings} from "../app/lib/readingLanguage.mjs";
test("Yalnız görünür etkin yazıların kimlikleri yerel çeviri aramasına girer",async()=>{
 const base={status:"active",user_id:"owner",reply_language:"tr",content:"Gül"};
 const input=visibleThread({contribution_id:"m",discussion_replies:[
   {...base,id:"first"},{...base,id:"child",root_reply_id:"first"},
   {...base,id:"blocked",status:"suspended"},{...base,id:"media",media_kind:"video"},
   {...base,id:"removed",status:"withdrawn"},{...base,id:"same",reply_language:"en"},
   {...base,id:"lost",root_reply_id:"missing"}
 ]},"owner");
 const record={contribution_id:"m",source_language:"tr",target_language:"English",
   original_content:"Gül",translated_content:"Rose",secret:"internal",root_reply_id:null};
 const [output]=await withReplyReadings([input],"English",names,async(ids,lang)=>{
   assert.deepEqual(ids,["first","child"]);
   assert.equal(lang,"en");
   return [{...record,reply_id:"first"},{...record,reply_id:"child",root_reply_id:"other"},
     {...record,reply_id:"blocked"},{...record,reply_id:"first",contribution_id:"other"}];
 });
 const [first,...others]=output.discussion_replies;
 assert.equal(replyReading(first,"m","English",names).text,"Rose");
 assert.equal("secret" in first.readings[0],false);
 assert.ok(others.every(r=>!r.readings));
 assert.ok(input.discussion_replies.every(r=>!r.readings));
 const requested=[];
 const [changed]=await withReplyReadings([output],"Türkçe",names,ids=>{requested.push(...ids);return []});
 assert.deepEqual(requested,["same"]);
 assert.ok(changed.discussion_replies.every(r=>!r.readings));
});
test("Bir grup okunamazsa özgün yanıtlar kalır ve sonraki grup işlenir",async()=>{
 const rows=Array.from({length:76},(_,i)=>({id:"r"+i,status:"active",language:"tr",content:"Gül"}));
 const sizes=[];
 const [result]=await withReplyReadings([{contribution_id:"m",discussion_replies:rows}],"en",names,async ids=>{
   sizes.push(ids.length);
   if(ids.length===75)throw Error("unavailable");
   return [{reply_id:"r75",contribution_id:"m",source_language:"tr",target_language:"en",
     original_content:"Gül",translated_content:"Rose",root_reply_id:null}];
 });
 assert.deepEqual(sizes,[75,1]);
 assert.equal(result.discussion_replies[0].content,"Gül");
 assert.equal(result.discussion_replies[75].readings[0].translated_content,"Rose");
});

import {cardLookupQueue} from "../app/lib/readingLanguage.mjs";
test("68 kartta en fazla dört çeviri aranır, kapanan kartlar sıradan çıkar",async()=>{
 const queue=cardLookupQueue(),calls=[];
 const controllers=Array.from({length:68},()=>new AbortController());
 let peak=0,active=0;
 const requests=controllers.map(({signal},i)=>queue(signal,async()=>{
   calls.push(i);
   peak=Math.max(peak,++active);
   await new Promise(resolve=>setImmediate(resolve));
   active--;
   if(i===2)throw Error("offline");
   return i;
 }));
 controllers[4].abort();
 controllers[67].abort();
 const results=await Promise.allSettled(requests);
 assert.equal(peak,4);
 assert.deepEqual(calls,Array.from({length:67},(_,i)=>i).filter(i=>i!==4));
 assert.equal(results[2].status,"rejected");
 assert.equal(results[66].value,66);
 assert.equal(active,0);
});
test("Kart açılırken oturum değişirse eski sorgu başlamaz",async()=>{
 const queue=cardLookupQueue(1),c=new AbortController();
 const stale=queue(c.signal,()=>assert.fail("eski oturum"));
 c.abort();
 await stale;
 await queue(c.signal,()=>assert.fail("iptal edildi"));
 assert.equal(await queue(new AbortController().signal,()=>"new"),"new");
});

import {readingAliases,savedReading} from "../app/lib/readingLanguage.mjs";
test("Dil kodu ve dil adı aynı güncel çeviriye ulaşır",()=>{
 const t={target_language:"en",contribution_id:"r",translated_content:"Rose",original_content:"Gül",source_language:"tr"};
 assert.deepEqual(readingAliases("English",names),["en","EN","English"]);
 assert.deepEqual(readingAliases("Malay",{ms:"Bahasa Melayu"}),["ms","MS","Bahasa Melayu","Malay"]);
 assert.deepEqual(readingAliases("unknown",names),[]);
 for(const label of ["English","EN","en"]){
   const saved=savedReading([t,{...t,target_language:"English"}],row,label,names);
   assert.equal(saved.target_language,label);
   assert.equal(verifiedReading(saved,row,label,names),"Rose");
 }
 assert.equal(t.target_language,"en");
});
test("Aynı dilde farklı çeviriler karışmaz, eski veya ilgisiz satırlar dışarıda kalır",()=>{
 const t={target_language:"English",contribution_id:"r",translated_content:"Rose",original_content:"Gül",source_language:"tr"};
 const other={...t,target_language:"en",translated_content:"A rose"};
 assert.equal(savedReading([t,other],row,"en",names),null);
 for(const patch of [{original_content:"Eski"},{source_language:"fa"},{target_language:"ar"},{contribution_id:"other"}]){
   assert.equal(savedReading([t,{...other,...patch}],row,"en",names).translated_content,"Rose");
 }
});
