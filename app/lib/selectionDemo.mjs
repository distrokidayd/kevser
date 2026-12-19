import {scoreSummary,firstSelection} from "./scoreSummary.mjs";

export function selectionDemo(main,replyNet){
 const sample={id:"example",created_at:"2026-02-01",...scoreSummary(main,[{id:"r",score:replyNet}])};
 const rows=Array.from({length:89},(_,i)=>{
   const score=i<39?200:0;
   return {id:String(i),main:score,overall:score,created_at:new Date(1700000000000+i*1000).toISOString()};
 });
 const result=firstSelection([...rows,sample]);
 return {...result,sample,included:result.selected.some(row=>row.id===sample.id)};
}
