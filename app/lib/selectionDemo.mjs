import {scoreSummary,firstSelection} from "./scoreSummary.mjs";

export function selectionDemo(main,replyNet,policy){
 const sample={id:"example",created_at:"2026-02-01",...scoreSummary(main,[{id:"r",score:replyNet}])};
 const rows=Array.from({length:89},(_,i)=>{
   const score=i<39?200:0;
   return {id:String(i),main:score,overall:score,created_at:new Date(1700000000000+i*1000).toISOString()};
 });
 const result=firstSelection([...rows,sample],policy);
 return {...result,sample,remaining:Math.max(0,40-result.count),eligible:main>=(policy?.minimumMain??200)||sample.overall>=(policy?.minimumOverall??300),included:result.selected.some(row=>row.id===sample.id)};
}
