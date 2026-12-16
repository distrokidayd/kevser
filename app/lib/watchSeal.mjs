// The server still checks ownership on submission. This only refreshes the editor hint.
export function watchSeal({events,request,member,slug,report}){
  let active;
  async function check(){
    active?.abort();
    const controller=new AbortController();
    active=controller;
    report("checking");
    try{
      const response=await request("/api/check-user-book",{
        method:"POST",cache:"no-store",signal:controller.signal,
        headers:{"Content-Type":"application/json"},body:JSON.stringify({book_slug:slug})
      });
      const data=await response.json();
      if(controller.signal.aborted)return;
      if(!response.ok||data.ok!==true||data.member!==member||data.book_slug!==slug||
         typeof data.hasBook!=="boolean")throw Error();
      report(data.hasBook?"verified":"missing");
    }catch{
      if(!controller.signal.aborted)report("error");
    }
  }
  events.addEventListener("focus",check);
  return {check,stop(){
    events.removeEventListener("focus",check);
    active?.abort();
  }};
}
