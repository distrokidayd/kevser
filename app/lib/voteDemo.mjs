import {votePreview} from "./votePreview.mjs";
export function newDay(state){
 return {day:(state?.day||0)+1,positive:100,negative:100,votes:state?.votes||{}};
}
export function balance(state,id,factor){
 const {positive,negative,day}=state;
 const vote=state.votes[id];
 return {positive,negative,day,factor,previous:vote?.value||0,paid:vote?.day===day?vote.paid:0};
}
export function cast(state,id,factor,value){
 const before=balance(state,id,factor);
 const change=votePreview(before,Math.sign(value),Math.abs(value));
 if(!change.allowed)throw Error("Günlük puanınız yetersiz.");
 const paid=(Math.sign(value)===Math.sign(before.previous)?before.paid:0)+change.cost;
 const vote={day:state.day,value,paid,score:change.score};
 return {...state,positive:change.afterPositive,negative:change.afterNegative,votes:{...state.votes,[id]:vote}};
}
