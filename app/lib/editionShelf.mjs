// Keep the score captured at publication. A filtered language edition may
// have fewer public contributions than the full book selection round.
export function editionShelf(round,published){
 const groups=new Map();
 function include(no,date=null){
   if(!Number.isSafeInteger(no)||no<2)return;
   if(!groups.has(no))groups.set(no,{number:no,date,list:[]});
   return groups.get(no);
 }
 for(const issue of round?.archive||[])include(issue.edition,issue.published_at);
 for(const row of published){
   if(row.status==="active")include(row.edition)?.list.push(row);
 }
 const archive=[...groups.values()].sort((a,b)=>a.number-b.number);
 // The RPC already breaks score ties by newest timestamp, then UUID.
 for(const item of archive)item.list.sort((a,b)=>b.score-a.score);
 const latest=archive.at(-1)?.number??1;
 const progress=round&&!round.refreshState&&round.edition>latest?round:null;
 return {archive,current:round?.edition>latest?round.edition:latest+1,progress};
}

// Do not present a missing or inconsistent count as an open selection.
export function selectionCounter(data){
 const count=n=>Number.isSafeInteger(n)&&n>=0;
 if(!data||!count(data.edition)||data.edition<2||!count(data.threshold)||!data.threshold||
    !count(data.waiting)||!count(data.minimumMain)||!count(data.minimumOverall)||
    data.remaining!==Math.max(0,data.threshold-data.waiting)||
    data.places!==Math.ceil(data.threshold/2))return false;
 if(data.archive!=null&&(!Array.isArray(data.archive)||data.archive.some(issue=>
   !count(issue?.edition)||issue.edition<2||issue.edition>=data.edition)))return false;
 return data;
}

export async function readSelectionProgress(bookSlug,signal,receive,request=fetch){
  try{
    const response=await request("/api/book-selection?book="+encodeURIComponent(bookSlug),{signal,cache:"no-store"});
    if(!response.ok)throw Error();
    const data=await response.json();
    if(!signal.aborted)receive(selectionCounter(data));
  }catch{
    if(!signal.aborted)receive(false);
  }
}

// Independent teaching example, never populated from reader notes or votes.
export function exampleSelection(qualified=39){
 const waiting=Number.isInteger(qualified)?Math.max(0,Math.min(90,qualified)):39;
 return {edition:2,total:90,waiting,threshold:40,remaining:Math.max(0,40-waiting),places:20,
   minimumMain:200,minimumOverall:300,archive:[]};
}

export function refreshSelection(previous,bookSlug,result){
 const prior=previous?.bookSlug===bookSlug?previous:null;
 const archive=prior?.archive??[];
 if(!result)return {bookSlug,archive,edition:prior?.edition,refreshState:result===false?"failed":"loading"};
 return {...result,bookSlug,archive:result.archive??archive};
}

export function publicationChoices(round,published){
 const {archive}=editionShelf(round,published);
 return archive.reverse().map(({number,list})=>({number,count:list.length}));
}
