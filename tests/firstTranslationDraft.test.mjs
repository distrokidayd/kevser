import test from "node:test";
import assert from "node:assert/strict";
import {firstTranslationExample,checkFirstTranslation} from "../scripts/firstTranslationDraft.mjs";
test("Tek dilin ilk taslağı ayrı teslim onayı ister",()=>{
 const state=firstTranslationExample();
 assert.equal(checkFirstTranslation(state,structuredClone(state.request)),true);
 for(const change of [{targetLanguage:"fr"},{translationId:"ceviri-tr-01"},{editionId:"other"},
   {draftId:"other"},{deliveryApprovalId:"plan-01"},{previousEditionId:null},{selectionId:"x"}])
  assert.throws(()=>checkFirstTranslation(state,{...state.request,...change}),/DRAFT_APPROVAL_REQUIRED/);
 state.approval.active=false;
 assert.throws(()=>checkFirstTranslation(state,state.request),/DRAFT_APPROVAL_REQUIRED/);
});
test("Kaynak, izin, plan ve ilk baskı yeniden doğrulanır",()=>{
 for(const [key,change,error] of [["source",{sourceVersion:2},/STALE_SOURCE/],
   ["permit",{active:false},/PERMIT_REQUIRED/],["approval",{active:false},/PLAN_APPROVAL_REQUIRED/],
   ["target",{editionNumber:2},/INVALID_FIRST_TARGET/],["target",{targetLanguage:"de"},/INVALID_FIRST_TARGET/]]){
   const state=firstTranslationExample();
   Object.assign(key==="target"?state.target:state.plan[key],change);
   assert.throws(()=>checkFirstTranslation(state,state.request),error);
 }
});
