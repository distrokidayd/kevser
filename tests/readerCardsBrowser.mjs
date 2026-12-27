// node tests/readerCardsBrowser.mjs ../kevser-form-test/node_modules
// Isolated dependencies: react and react-dom 19.2.4, esbuild-wasm 0.25.12.
import {createRequire} from "node:module";
import {mkdtempDisposableSync} from "node:fs";
import {resolve,join} from "node:path";
import {tmpdir} from "node:os";
import {createServer} from "node:http";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import assert from "node:assert/strict";
const deps=resolve(process.argv[2]||"node_modules");
const {build}=createRequire(import.meta.url)(join(deps,"esbuild-wasm"));
const bundle=await build({plugins:[{name:"sessions",setup(build){
 build.onResolve({filter:/^(?:@clerk\/nextjs|.*\/LanguageContext)$/},()=>({path:"fake",namespace:"fixture"}));
 build.onLoad({filter:/.*/,namespace:"fixture"},()=>({contents:'export const useAuth=()=>window.auth,useLanguage=()=>({readingLanguage:"Türkçe",loadingLanguage:false})'}));
}}],outdir:"memory",external:["/kevser/*"],bundle:true,write:false,nodePaths:[deps],jsx:"automatic",loader:{".js":"jsx",".module.css":"local-css"},
 define:{"process.env.NODE_ENV":'"production"'},stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
import {createRoot} from "react-dom/client";
import Reader from "./app/components/ReaderBook.js";
const root=createRoot(document.querySelector("main"));
const q=s=>document.querySelector(s),field=name=>q("[name="+name+"]");
const check=(v,msg)=>{if(!v)throw Error(msg)};
async function until(fn,msg){
 for(let n=0;n<200;n++){if(fn())return;await new Promise(r=>setTimeout(r,20))}
 throw Error(msg);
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
async function run(){
 root.render(<Reader sample={[]} rows={rows} title="Rubailer" author="Ömer Hayyam" threads={[]} published={[]} editionKey="1-fa"/>);
 await expect(1,3);
 const back=q('[aria-label="Önceki katkılar"]'),next=q('[aria-label="Sonraki katkılar"]');
 back.click();await expect(66,68);next.click();await expect(1,3);
 next.click();await expect(4,6);
 swipe(region(),30,52);await expect(7,9);
 swipe(region(),330,54);await expect(4,6);
 swipe(region(),110,390);swipe(region(),30,50,true);swipe(region().querySelector("button"),30,50);
 await new Promise(r=>setTimeout(r,40));await expect(4,6);
 check(!region().innerText.includes("Son 4"),"excerpt");
 button(region(),"Sayfayı büyüt").click();
 await until(()=>q("dialog[open]")?.innerText.includes("Son 4"),"full text");
 const closed=new Promise(resolve=>q("dialog").addEventListener("close",resolve,{once:true}));
 button(q("dialog"),"Sayfayı küçült").click();
 await until(()=>!q("dialog[open]"),"close");await expect(4,6);
 button(document,"Tümünü gör").click();
 await closed;
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 await until(()=>q("dialog[open]")?.querySelectorAll("article").length===68,"gallery");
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
 console.log("PASS: carousel, touch, expanded text and gallery");
}finally{server.close();server.closeAllConnections();profile.remove()}
