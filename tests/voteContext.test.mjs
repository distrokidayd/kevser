import {dailyVoteUsage,voteContext} from "../app/lib/votePreview.mjs";
import test from "node:test";
import assert from "node:assert/strict";
test("Vote labels distinguish the displayed score from the member's balance",()=>{
 assert.equal(voteContext(false,1280,4).score,"1.280");
 assert.match(voteContext(false,1280,4).weight,/×4/);
 assert.match(voteContext(false,-10,1).weight,/×1/);
 assert.equal(voteContext(true,0,1).score,"—");
 assert.match(voteContext(true,0,1).weight,/×1/);
 assert.equal(voteContext(true,null,1).score,"—");
});

test("Günlük kullanım iki yönde ayrı gösterilir, mühür bakiyeyi çarpmaz",()=>{
 assert.deepEqual(dailyVoteUsage({positive:80,negative:100,factor:4}),{positive:20,negative:0});
 assert.deepEqual(dailyVoteUsage({positive:0,negative:23,factor:1}),{positive:100,negative:77});
 assert.equal(dailyVoteUsage({positive:102,negative:100}),null);
 assert.equal(voteContext(false,0,4).score,"0");
 assert.equal(voteContext(true,-5,1).score,"-5");
});
