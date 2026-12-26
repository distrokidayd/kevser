import {readerHeaders} from "./readerReplies.mjs";
// The server still checks ownership on submission. This only refreshes the editor hint.
export function watchSeal({events,request,member,sessionId,slug,report}){
  if(!member||!sessionId||!slug)return {check(){report("error")},stop(){}};
  let active,stopped=false;
  async function check(){
    if(stopped)return;
    active?.abort();
    const controller=new AbortController();
    active=controller;
    report("checking");
    try{
      const response=await request("/api/check-user-book",{
        method:"POST",cache:"no-store",signal:controller.signal,
        headers:{...readerHeaders(member,sessionId),"Content-Type":"application/json"},body:JSON.stringify({book_slug:slug})
      });
      const data=await response.json();
      if(controller.signal.aborted)return;
      if(!response.ok||data.ok!==true||data.member!==member||data.book_slug!==slug||
         typeof data.hasBook!=="boolean")throw Error();
      report(data.hasBook?"verified":"missing");
    }catch{
      if(!controller.signal.aborted)report("error");
    }finally{
      if(active===controller)active=null;
    }
  }
  const doc=events.document;
  function suspend(){
    active?.abort();
    active=null;
  }
  function resume(){
    if(!doc?.hidden&&!active&&!stopped)void check();
  }
  function visible(){if(doc.hidden)suspend();else resume()}
  function restored(event){if(event.persisted)resume()}
  events.addEventListener("focus",resume);
  events.addEventListener("pagehide",suspend);
  events.addEventListener("pageshow",restored);
  doc?.addEventListener("visibilitychange",visible);
  return {check,stop(){
    stopped=true;
    events.removeEventListener("focus",resume);
    events.removeEventListener("pagehide",suspend);
    events.removeEventListener("pageshow",restored);
    doc?.removeEventListener("visibilitychange",visible);
    suspend();
  }};
}

export function writtenSealRequired(status,result){
 return status===403&&result?.ok===false&&result.code==="SEAL_REQUIRED";
}
