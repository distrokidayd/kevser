import {voteContext} from "../app/lib/votePreview.mjs";
import test from "node:test";
import assert from "node:assert/strict";
test("Vote labels distinguish the displayed score from the member's balance",()=>{
 assert.equal(voteContext(false,1280,4).score,"1.280");
 assert.match(voteContext(false,1280,4).weight,/×4/);
 assert.match(voteContext(false,-10,1).weight,/×1/);
 assert.equal(voteContext(true,0,1).score,"0");
 assert.match(voteContext(true,0,1).weight,/×1/);
 assert.equal(voteContext(true,null,1).score,"—");
});
