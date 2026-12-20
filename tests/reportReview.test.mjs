import test from "node:test";
import assert from "node:assert/strict";
import {reportReview,sameReviewMember} from "../app/lib/reportReview.mjs";

const row={id:"r",contribution_id:"c",contributions:{user_id:"author",content:"text",status:"suspended"},
  appeals:[{contribution_id:"c",user_id:"wrong",reason:"wrong"},{contribution_id:"c",user_id:"author",reason:"private",status:"pending"}],
  publisher_votes:["one","one","two"].map(userId=>({userId,decision:"approve",votedAt:"2026-01-01T00:00:00Z"}))};
test("Yayıncı tekrarlı oyu bir kez görür, itirazı ve kimlikleri alamaz",()=>{
  const data=reportReview(row,"one",false);
  assert.equal(data.yes,2);
  assert.equal(data.voted,true);
  assert.equal(data.appeal,null);
  assert.equal(data.deadline,Date.parse("2026-01-02T00:00:00Z"));
  assert.doesNotMatch(JSON.stringify(data),/private|author|one|two/);
});
test("Yönetici yalnızca ilgili katkı sahibinin itirazını görür",()=>{
  const data=reportReview(row,"admin",true);
  assert.equal(data.appeal.reason,"private");
  assert.equal(data.status,"Yönetici kararı bekleniyor");
  assert.equal(data.pendingAppeal,true);
  assert.equal(reportReview(row,"publisher",false).pendingAppeal,false);
  assert.equal(reportReview({...row,admin_decision:"restore_from_appeal"},"admin",true).pendingAppeal,false);
});
test("Yanıt, üst katkının metnini ve itirazını devralmaz",()=>{
  const data=reportReview({...row,reply_id:"reply",discussion_replies:{content:"answer"}},"admin",true);
  assert.equal(data.text,"answer");
  assert.equal(data.appeal,null);
  assert.equal(data.deadline,undefined);
});

test("Başvuru ve şikâyet işlemleri yalnız formu açan oturumla eşleşir",()=>{
 const req=new Request("https://example.invalid",{headers:{"x-kevser-member":"a"}});
 assert.equal(sameReviewMember(req,"a"),true);
 for(const id of ["b",null,undefined,""])assert.equal(sameReviewMember(req,id),false);
 assert.equal(sameReviewMember(new Request(req.url),"a"),false);
});

import {reviewList} from "../app/lib/reportReview.mjs";
test("İtirazlar yalnız yöneticiye dönen bağlı itirazları içerir",()=>{
 const rows=[{id:"a",appeal:null},{id:"b",appeal:{id:"1",status:"pending"}},{id:"c",appeal:{id:"2",status:"accepted"}}];
 assert.deepEqual(reviewList(rows,true).map(r=>r.id),["b","c"]);
 assert.equal(reviewList(rows,false).length,3);
});

import {publisherQueue} from "../app/lib/reportReview.mjs";
test("Yayıncı havuzu henüz oy verilebilen ve daha önce oylanan şikâyetleri ayırır",()=>{
 const active={...row,contributions:{...row.contributions,status:"active"},publisher_votes:[]};
 const rows=[active,{...active,publisher_votes:[{userId:"one",decision:"reject"}]},row,
    {...active,publisher_votes:["two","three"].map(userId=>({userId,decision:"reject"}))}]
   .map((record,i)=>reportReview({...record,id:String(i)},"one",false,Date.now(),true));
 assert.deepEqual(publisherQueue(rows,"available").map(r=>r.id),["0"]);
 assert.deepEqual(publisherQueue(rows,"voted").map(r=>r.id),["1","2"]);
 assert.equal(publisherQueue(rows,"all").length,4);
 assert.deepEqual(publisherQueue([reportReview(active,"one",false)],"available"),[]);
});
