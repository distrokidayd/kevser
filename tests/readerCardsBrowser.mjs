// node tests/readerCardsBrowser.mjs ../kevser-form-test/node_modules
// Isolated dependencies: react and react-dom 19.2.4, esbuild-wasm 0.25.12.
import {sampleReplyView} from "../app/lib/studioSampleReplies.mjs";
import {createRequire} from "node:module";
import {readFileSync,mkdtempDisposableSync} from "node:fs";
import {resolve,join} from "node:path";
import {tmpdir} from "node:os";
import {createServer} from "node:http";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import assert from "node:assert/strict";
const deps=resolve(process.argv[2]||"node_modules");
const {build}=createRequire(import.meta.url)(join(deps,"esbuild-wasm"));
// Exercise the same per-member gate that wires DiscussionReply into the book.
const page=readFileSync("app/components/BookDiscussionPage.js","utf8");
const replySlot=page.match(/replyForm=\{(\(row,root\)=>[\s\S]*?:null)\}/)?.[1];
assert.ok(replySlot?.includes("<DiscussionReply"));
const bundle=await build({plugins:[{name:"sessions",setup(build){
 build.onResolve({filter:/^(?:next\/(?:navigation|link)|@clerk\/nextjs|.*\/LanguageContext)$/},()=>({path:"fake",namespace:"fixture"}));
 build.onLoad({filter:/.*/,namespace:"fixture"},()=>({contents:'export default "a";export const useRouter=()=>({}),useParams=()=>({lang:"tr"}),SignInButton=({children})=>children,useAuth=()=>window.auth,useClerk=()=>({openSignIn:window.mockLogin}),useLanguage=()=>({readingLanguage:"Türkçe",loadingLanguage:false})'}));
}}],outdir:"memory",external:["/kevser/*","jszip"],bundle:true,write:false,nodePaths:[deps],jsx:"automatic",loader:{".js":"jsx",".module.css":"local-css"},
 define:{"process.env.NODE_ENV":'"production"'},stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
import {createRoot} from "react-dom/client";
import {checkSources} from "./tests/readerSources.jsx";
import {checkStudio} from "./tests/readerStudio.jsx";
import {checkCatalog} from "./tests/readerCatalog.jsx";
import {checkSeal} from "./tests/readerSeal.jsx";
import {checkVisitor} from "./tests/readerVisitor.jsx";
import {checkRoom} from "./tests/readerRoom.jsx";
import {checkMessages} from "./tests/readerMessages.jsx";
import {checkActions} from "./tests/readerActions.jsx";
import Reader from "./app/components/ReaderBook.js";
import ReaderSetup from "./app/components/ReaderSetup.js";
import DiscussionReply from "./app/components/DiscussionReply.js";
import {canShowReplyForm} from "./app/lib/readerReplies.mjs";
let error="";
window.addEventListener("error",e=>error=e.message);
const root=createRoot(document.querySelector("main"));
const q=s=>document.querySelector(s),field=name=>q("[name="+name+"]");
const check=(v,msg)=>{if(!v)throw Error(msg)};
async function until(fn,msg){
 for(let n=0;n<200;n++){if(fn())return;await new Promise(r=>setTimeout(r,20))}
 throw Error(msg+" "+error+" "+q("dialog")?.outerHTML.slice(0,190));
}
const rows=Array.from({length:68},(_,i)=>({id:String(i+1),type:"commentary",title:"Kart "+(i+1),content:"Deneme ".repeat(90)+"Son "+(i+1),score:100-i}));
const region=()=>q('[aria-label="Katkı kartları"]');
const button=(node,label)=>[...node.querySelectorAll("button")].find(b=>b.textContent.includes(label));
function swipe(node,x,y,cancel=false){
 const point=(a,b)=>new Touch({identifier:7,target:node,clientX:a,clientY:b});
 const send=(type,touches,changedTouches)=>node.dispatchEvent(new TouchEvent(type,{bubbles:true,touches,changedTouches}));
 send("touchstart",[point(220,50)],[]);
 if(cancel)send("touchcancel",[],[point(220,50)]);
 send("touchend",[],[point(x,y)]);
}
async function expect(first,last){
 await until(()=>q('[aria-label="68 katkıdan '+first+'–'+last+' arası"]'),"range "+first);
 const cards=region().querySelectorAll("article");
 check(cards.length===last-first+1&&cards[0].textContent.includes("Kart "+first),"card set");
 check(document.documentElement.scrollWidth<=innerWidth+1,"overflow "+document.documentElement.scrollWidth+"/"+innerWidth);
}
async function replies(userId){
 const sample=false,trialVotes=false,isLoaded=true,isSignedIn=!!userId,editionKey="1-fa",replyMedia=true,loadThreads=()=>{};
 window.auth={userId,sessionId:"session-"+userId,isLoaded};
 const replyForm=${replySlot};
 const post={...rows[0],user_id:"writer",status:"active",source_language:"tr",score:1280};
 const threads=[{contribution_id:post.id,discussion_replies:[
  {id:"r1",user_id:"reader",score:5,content:"First reply",created_at:"2025-01-01"},
  {id:"r2",user_id:"writer",root_reply_id:"r1",score:2,content:"Continuation",created_at:"2025-01-02"}
 ]}];
 const old=region();
 root.render(<Reader key={userId} rows={[post]} threads={threads} published={[]} title="Rubailer" author="Ömer Hayyam" editionKey={editionKey} replyForm={replyForm}/>);
 await until(()=>region()!==old&&region()?.innerText.includes("1287"),"total");
 const modal=()=>q("main dialog[open]");
 button(region(),"Sayfayı büyüt").click();
 check(modal(),"closed "+userId);
 await until(()=>modal()?.innerText.includes("First reply"),"root "+userId);
 button(modal(),"Yanıtı büyüt").click();
 await until(()=>modal()?.innerText.includes("Continuation"),"series");
 const text=modal().innerText;
 for(const label of ["Asıl puan 1280","Genel puan 1287","Yanıt puanı 5","Yanıt genel puanı 7"])check(text.includes(label),label);
 check(!text.includes("Son 1"),"original visible");
 modal().querySelector("summary").click();
 await until(()=>modal().innerText.includes("Son 1"),"original hidden");
 button(modal(),"Yanıtla").click();
 const nested=()=>modal()?.querySelector("dialog[open]");
 await until(()=>nested(),"nested reply");
 if(userId==="third"){
  check(nested().querySelector("[role=alert]")&&!nested().querySelector("textarea"),"outsider");
 }else{
  const values=[...nested().querySelectorAll("input[readonly]")].map(i=>i.value);
  check(values.includes("Yanıta yanıt")&&values.includes("İlgili yanıt")&&nested().querySelector("textarea"),"author "+userId);
 }
 button(nested(),"Kapat").click();
 await until(()=>!nested(),"dismiss");
 button(modal(),"Yoruma dön").click();
 await until(()=>modal()?.innerText.includes("Yanıtı büyüt"),"return");
 check(document.activeElement.textContent.includes("Yanıtı büyüt"),"reply focus restored");
 button(modal(),"Sayfayı küçült").click();
 await until(()=>!modal(),"exit");
}
async function editions(){
 const modal=()=>q("main dialog[open]");
 const dismiss=async()=>{button(modal(),"Sayfayı küçült").click();await until(()=>!modal(),"close edition")};
 const props={title:"Rubailer",author:"Ömer Hayyam",editionKey:"1-fa",threads:[],rows:[],published:[]};
 root.render(<Reader {...props} key="guide" sample={[]}/>);
 await until(()=>button(q("main"),"Seçim örneği"),"example");
 button(q("main"),"Seçim örneği").click();
 await until(()=>modal()?.innerText.includes("1 nitelikli katkı daha gerekiyor"),"39 of 40");
 const range=modal().querySelector("input[type=range]");
 Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(range,"40");
 range.dispatchEvent(new Event("input",{bubbles:true}));
 await until(()=>modal().innerText.includes("asıl puanı en yüksek 20"),"20 candidates");
 button(modal(),"39 katkıya dön").click();
 await until(()=>range.value==="39","reset sample");
 await dismiss();
 const published=rows.slice(0,4).map((r,i)=>({...r,source_language:"tr",status:i===1?"withdrawn":"active",edition:i===3?3:2,score:[200,700,650,550][i]}));
 const round={edition:5,threshold:75,waiting:75,remaining:0,places:38,minimumMain:200,minimumOverall:300,archive:[2,3,4].map(edition=>({edition}))};
 root.render(<Reader {...props} key="real-layout" round={round} published={published}/>);
 await until(()=>button(q("main"),"5. baskı hazırlanıyor"),"fifth edition");
 const archive=[...q("main").querySelectorAll("button")].filter(b=>b.textContent.includes("Yayımlandı"));
 check(archive.length===3,"covers");
 archive[0].click();
 await until(()=>modal()?.querySelectorAll("article").length===2,"active published");
 check(modal().querySelector("article").innerText.includes("Kart 3")&&!modal().innerText.includes("Kart 2"),"published order");
 button(modal(),"Sayfayı büyüt").click();
 await until(()=>modal()?.innerText.includes("Son 3"),"published full");
 button(modal(),"Listeye dön").click();
 await until(()=>modal()?.querySelectorAll("article").length===2,"back to edition");
 await dismiss();
 archive[2].click();
 await until(()=>modal()?.innerText.includes("görüntülenebilen katkı yok"),"empty language");
 await dismiss();
 button(q("main"),"5. baskı hazırlanıyor").click();
 await until(()=>modal()?.innerText.includes("en yüksek 38 katkı"),"rounded places");
 await dismiss();
}
async function run(){
 root.render(<Reader sample={[]} rows={rows} people={()=> <p>Örnek yazar bilgileri</p>} title="Rubailer" author="Ömer Hayyam" threads={[]} published={[]} editionKey="1-fa"/>);
 await expect(1,3);
 const back=q('[aria-label="Önceki katkılar"]'),next=q('[aria-label="Sonraki katkılar"]');
 back.click();await expect(66,68);next.click();await expect(1,3);
 next.click();await expect(4,6);
 swipe(region(),30,52);await expect(7,9);
 swipe(region(),330,54);await expect(4,6);
 swipe(region(),110,390);swipe(region(),30,50,true);swipe(region().querySelector("button"),30,50);
 await new Promise(r=>setTimeout(r,40));await expect(4,6);
 check(!region().innerText.includes("Son 4"),"excerpt");
 const opener=button(region(),"Sayfayı büyüt");
 opener.focus();opener.click();
 await until(()=>q("dialog[open]")?.innerText.includes("Son 4"),"full text");
 button(q("dialog[open]"),"Yazar ve Ayrıntılar").click();
 await until(()=>q("dialog[open]")?.innerText.includes("Örnek yazar bilgileri"),"author details");
 check(document.activeElement===button(q("dialog[open]"),"Yoruma dön"),"author back focus");
 button(q("dialog[open]"),"Yoruma dön").click();
 await until(()=>q("dialog[open]")?.innerText.includes("Son 4"),"back from author");
 check(document.activeElement===button(q("dialog[open]"),"Yazar ve Ayrıntılar"),"author focus restored");
 const closed=new Promise(resolve=>q("dialog").addEventListener("close",resolve,{once:true}));
 button(q("dialog"),"Sayfayı küçült").click();
 await until(()=>!q("dialog[open]"),"close");await expect(4,6);
 check(document.activeElement===opener,"card focus restored");
 button(document,"Tümünü gör").click();
 await closed;
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 await until(()=>q("dialog[open]")?.querySelectorAll("article").length===68,"gallery");
 for(const member of ["third","writer","reader"])await replies(member);
 await checkActions({root,button,until,check,q});
 await editions();
 await checkRoom({root,button,until,check,q});
 await checkMessages({root,button,until,check,q});
 await checkSources({root,until,check,q});
 await checkVisitor({root,button,until,check,q});
 await checkSeal({root,button,until,check,q});
 await checkCatalog({root,button,until,check,q});
 await checkStudio({root,button,until,check,q},${JSON.stringify([sampleReplyView("devam"),sampleReplyView("dizi")])});
 root.render(<ReaderSetup setup={{environment:"Önizleme",rows:[["Özel yazışma",false,"KEVSER_READER_MESSAGES"]]}}/>);
 await until(()=>q("main summary")?.textContent.includes("1 kapalı"),"admin setup");
 q("main summary").click();
 check(q("main").innerText.includes("KEVSER_READER_MESSAGES")&&document.documentElement.scrollWidth<=innerWidth+1,"admin dependency hint");
 q("main details details summary").click();
 check(q("main").innerText.includes("checkReaderSetup.sql")&&document.documentElement.scrollWidth<=innerWidth+1,"preview diagnostic guide");
 q("main summary").click();
 check(!q("main").innerText.includes("KEVSER_READER_MESSAGES"),"close admin setup");
}
const finish=msg=>{q("output").textContent=msg;navigator.sendBeacon("/finish")};
run().then(()=>finish("PASS"),e=>finish(e.message));
`}});
let release;
const server=createServer(({url},res)=>{
 if(url==="/hold"){release=()=>res.end("");return}
 if(url==="/finish"){release?.();return res.end()}
 if(url==="/style"){res.setHeader("Content-Type","text/css");return res.end(bundle.outputFiles.find(f=>f.path.endsWith(".css")).contents)}
 if(url==="/bundle"){res.setHeader("Content-Type","text/javascript");return res.end(bundle.outputFiles.find(f=>f.path.endsWith('.js')).contents)}
 res.setHeader("Content-Type","text/html;charset=utf-8");
 res.end('<!doctype html><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/style"><style>*{box-sizing:border-box}body{margin:0}</style><main></main><output></output><script async src="/hold"></script><script src="/bundle"></script>');
});
const profile=mkdtempDisposableSync(join(tmpdir(),"kevser-application-"));
try{
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const {stdout}=await promisify(execFile)(process.env.CHROME_PATH||"C:/Program Files/Google/Chrome/Application/chrome.exe",
 ["--headless","--disable-features=OverscrollHistoryNavigation","--window-size="+(process.argv[3]||"1366,768"),"--no-first-run","--disable-background-networking","--disable-extensions","--disable-gpu","--user-data-dir="+profile.path,"--dump-dom","http://127.0.0.1:"+server.address().port],{windowsHide:true,timeout:25000});
 assert.equal(stdout.match(/<output>(.*?)<\/output>/s)?.[1],"PASS");
 console.log("PASS: carousel, touch, expanded text gallery, reply roles, votes, removal, editions, book room, sources, visitor privacy, seals, catalogs and studio");
}finally{server.close();server.closeAllConnections();profile.remove()}
