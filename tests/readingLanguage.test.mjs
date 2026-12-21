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
