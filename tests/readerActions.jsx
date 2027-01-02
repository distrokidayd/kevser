import VoteDialog,{VoteButtons,GuestReaderAction} from "../app/components/VoteDialog.js";
import ReaderBook from "../app/components/ReaderBook.js";
import RemoveReaderItem from "../app/components/RemoveReaderItem.js";

// No HTTP writes. Verify what the controls would send and how they recover.
export async function checkActions({root,until,check,q}){
 window.auth={userId:"reader",sessionId:"test",isSignedIn:true,isLoaded:true};
 const modal=()=>q("main dialog[open]");
 function click(label){
  const scope=modal()||q("main");
  const target=[...scope.querySelectorAll("button")].find(b=>b.getClientRects().length&&b.textContent.includes(label));
  check(target&&!target.disabled,label+" missing: "+scope.innerText.slice(-100));
  target.click();
 }
 let guestLogin=false;
 root.render(<dialog id="guestVote"><VoteButtons id="p1" compact isLoaded isSignedIn={false}
  openSignIn={()=>{guestLogin=!document.querySelector("dialog[open]")}}/></dialog>);
 await until(()=>q("#guestVote button"),"guest vote button");
 q("#guestVote").showModal();
 q("#guestVote button").click();
 await until(()=>guestLogin,"close reader before guest login");
 const original=location.href;
 const id="00000000-0000-4000-a000-000000000021";
 const post={id,status:"active",type:"commentary",score:10,title:"Giriş dönüşü",content:"Seçilen yorum"};
 const house="00000000-0000-4000-a000-000000000099",book="b".repeat(32);
 for(const [path,editionKey,query] of [
  ["/tr/books/omerhayyam/rubailer/tr","246-tr-b","?baski=246-tr-b&sekme=katkilar"],
  ["/tr/publishers/"+house+"/"+book,"pub-"+house+"-"+book,"?sekme=katkilar"]
 ]){
 for(const action of ["Yanıtla","Oyla"]){
  history.replaceState(null,"",path);
  let redirect;
  window.mockLogin=options=>{if(!modal())redirect=options};
  window.auth={isLoaded:true,isSignedIn:false};
  const props={rows:[post],threads:[],published:[],title:"Rubailer",author:"Ömer Hayyam",editionKey,loading:"ready"};
  root.render(<ReaderBook key={action} {...props}
   mainVote={()=> <VoteDialog compact id={id} edition={props.editionKey}/>}
   replyForm={()=> <GuestReaderAction id={id} edition={props.editionKey}/>}/>);
  await until(()=>!modal()&&q("main").innerText.includes("Giriş dönüşü"),"guest card");
  click("Sayfayı büyüt");
  await until(()=>modal()?.innerText.includes(action),"guest "+action);
  [...modal().querySelectorAll("button")].find(b=>b.textContent.trim()===action).click();
  await until(()=>redirect,"login return "+action);
  check(redirect.forceRedirectUrl===path+query+"#okur-katkisi-"+id&&redirect.signUpForceRedirectUrl===redirect.forceRedirectUrl,"pin contribution");
  history.replaceState(null,"",redirect.forceRedirectUrl);
  window.auth={userId:"reader",sessionId:"test",isSignedIn:true,isLoaded:true};
  root.render(<ReaderBook key={"signed"+action} {...props}/>);
  await until(()=>modal()?.innerText.includes("Seçilen yorum"),"reopen selected contribution");
  click("Sayfayı küçült");
 }
 const replyId="00000000-0000-4000-a000-000000000022";
 const childId="00000000-0000-4000-a000-000000000023";
 const thread={contribution_id:id,discussion_replies:[{id:replyId,user_id:"member",score:3,content:"İlgili yanıt",created_at:"2027-01-01"},
  {id:childId,root_reply_id:replyId,user_id:"member",score:2,content:"Dizideki karşılık",created_at:"2027-01-02"}]};
 const props={rows:[post],threads:[thread],published:[],title:"Rubailer",author:"Ömer Hayyam",editionKey,loading:"ready"};
 for(const vote of [false,"root","child"]){
  history.replaceState(null,"",path);
  let redirect;
  window.mockLogin=options=>{if(!modal())redirect=options};
  window.auth={isLoaded:true,isSignedIn:false};
  root.render(<ReaderBook key={"reply"+vote} {...props}
   replyVote={(_,r)=>vote&&!!r.root_reply_id===(vote==="child")&&<GuestReaderAction vote id={id} edition={editionKey} root={r.id}/>}
   replyForm={(_,root)=>!vote&&root&&<GuestReaderAction id={id} edition={props.editionKey} root={root.id}/>}/>);
  await until(()=>!modal()&&q("main").innerText.includes("1 yanıt"),"guest reply card");
  click("Sayfayı büyüt");
  await until(()=>modal()?.innerText.includes("Yanıtı büyüt"),"reply listed");
  click("Yanıtı büyüt");
  await until(()=>modal()?.innerText.includes("Asıl yorumu göster"),"reply open");
  click(vote?"Oyla":"Yanıtla");
  await until(()=>redirect,"guest reply login");
  check(redirect.forceRedirectUrl===path+query+"&yanit="+(vote==="child"?childId:replyId)+"#okur-katkisi-"+id,"pin reply");
  history.replaceState(null,"",redirect.forceRedirectUrl);
  window.auth={userId:"reader",sessionId:"test",isSignedIn:true,isLoaded:true};
  root.render(<ReaderBook key={"back"+vote} {...props} threads={[]} threadsReady={false}/>);
  await until(()=>modal()?.innerText.includes("Yanıt yükleniyor"),"wait for thread");
  root.render(<ReaderBook key={"back"+vote} {...props}/>);
  await until(()=>modal()?.innerText.includes("İlgili yanıt"),"reply restored");
  if(vote==="child")check(document.activeElement.matches("article")&&document.activeElement.innerText.includes("Dizideki karşılık")&&!document.activeElement.innerText.includes("İlgili yanıt"),"focus exact child");
  click("Yoruma dön");
  await until(()=>modal()?.innerText.includes("Yanıtı büyüt"),"parent restored");
  click("Sayfayı küçült");
 }
 }
 history.replaceState(null,"",original);
 delete window.mockLogin;
 for(const reply of [false,true]){
  let saved=0,reads=0,writes=0,attempts=0,removed=0;
  const requests=[];
  window.fetch=async(path,opts)=>{
   const body=JSON.parse(opts.body);
   requests.push([path,body]);
   if(path==="/api/withdraw-reader-item"){
    attempts++;
    return attempts===1?Response.json({error:"Tekrar dene"},{status:409}):Response.json({ok:true});
   }
   if(body.value===undefined){
    reads++;
    return Response.json({positive:writes?0:80,negative:100,previous:writes?80:0,paid:writes?80:0,factor:reply?1:4});
   }
   writes++;
   if(!reply)throw Error("simulate dropped response");
   return Response.json({score:80,positive:0,negative:100});
  };
  const old=q("main button");
  root.render(<section key={String(reply)}>
    <VoteDialog compact id={reply?"r1":"p1"} reply={reply} edition="1-fa" title="Rubailer" total={0} onSaved={()=>saved++}/>
    <RemoveReaderItem main="p1" reply={reply?"r1":undefined} onRemoved={()=>removed++}/>
  </section>);
  await until(()=>q("main button")&&q("main button")!==old,"action controls");
  click("Oyla");
  await until(()=>modal()?.innerText.includes("En yüksek · 80"),"balance");
  const dismissed=new Promise(resolve=>modal().addEventListener("close",resolve,{once:true}));
  click("Kapat");await dismissed;
  check(!writes&&!saved,"cancelled vote");
  click("Oyla");
  await new Promise(r=>requestAnimationFrame(r));
  await until(()=>reads===2&&modal()?.innerText.includes("En yüksek · 80"),"balance retry");
  click("En yüksek");
  await until(()=>modal().innerText.includes(reply?"80 × 1 = +80":"80 × 4 = +320"),"weight");
  click("Oyu onayla");
  if(reply)await until(()=>saved===1&&!modal(),"reply vote");
  else{
   await until(()=>modal()?.innerText.includes("Tekrar onaylamanız gerekmiyor"),"lost response");
   check(reads===3,"balance reconciliation");
   click("Kapat");
  }
  const [route,body]=requests.find(([,b])=>b.value!==undefined);
  check(writes===1&&body.value===80&&body.expected.positive===80&&body.member==="reader","vote payload");
  check(reply?route==="/api/vote-reply"&&body.reply_id==="r1":route==="/api/vote-contribution"&&body.contribution_id==="p1","vote target");
  click("Sil");
  check(modal().innerText.includes(reply?"Yalnız bu yanıt":"Bağlı tüm yanıtlar"),"scope");
  click("Hayır");
  check(!attempts&&!removed,"cancelled removal");
  click("Sil");click("Evet, sil");
  await until(()=>modal()?.innerText.includes("Tekrar dene"),"removal error");
  check(!removed,"failed removal");
  click("Evet, sil");
  await until(()=>removed===1&&!modal(),"retry removal");
  const last=requests.at(-1)[1];
  check(attempts===2&&last.confirm&&last.main==="p1"&&(reply?last.kind==="reply"&&last.reply==="r1":last.kind==="main"&&!last.reply),"removal target");
 }
}
