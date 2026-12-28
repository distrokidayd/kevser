// Offline only. The site owns all state except the incoming envelope.
import {isDeepStrictEqual} from "node:util";
import {samplePublisherPlan,checkPublisherPlan} from "./studioDelivery.mjs";

export function firstTranslationExample(){
 const plan=samplePublisherPlan();
 const {publisherId,workId,translationId,sourceVersion,permitId,approvalId}=plan.request;
 const target={publisherId,workId,sourceTranslationId:translationId,sourceVersion,
   permitId,planApprovalId:approvalId,targetLanguage:"en",translationId:"ceviri-en-01",
   editionId:"baski-en-01",editionNumber:1};
 const binding={...target,kind:"first_translation_draft",draftId:"taslak-en-01",
   deliveryApprovalId:"teslim-en-01"};
 return {plan,target,approval:{active:true,binding},request:{...binding}};
}

export function checkFirstTranslation({plan,target,approval},request){
 checkPublisherPlan(plan);
 const source=plan.request;
 if(!target||target.publisherId!==source.publisherId||target.workId!==source.workId||
    target.sourceTranslationId!==source.translationId||target.sourceVersion!==source.sourceVersion||
    target.permitId!==source.permitId||target.planApprovalId!==source.approvalId||
    !source.targetLanguages.includes(target.targetLanguage)||target.editionNumber!==1||
    target.translationId===source.translationId||
    ![target.translationId,target.editionId].every(id=>typeof id==="string"&&id.trim()))
   throw Error("INVALID_FIRST_TARGET");
 const binding=approval?.binding;
 if(approval?.active!==true||!binding||
    ![binding.deliveryApprovalId,binding.draftId].every(id=>typeof id==="string"&&id.trim())||
    [source.approvalId,source.permitId].includes(binding.deliveryApprovalId)||
    !isDeepStrictEqual(binding,{...target,kind:"first_translation_draft",draftId:binding.draftId,
      deliveryApprovalId:binding.deliveryApprovalId})||!isDeepStrictEqual(request,binding))
   throw Error("DRAFT_APPROVAL_REQUIRED");
 return true;
}
