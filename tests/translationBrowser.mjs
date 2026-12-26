// Separate same-origin documents, synthetic users and local storage only.
import {createServer} from "node:http";
import {readFileSync,mkdtempSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import assert from "node:assert/strict";

const modules=new Map(["translationShelf","translationGroups"].map(name=>["/"+name,readFileSync("app/lib/"+name+".mjs")]));
const page=`<!doctype html><meta charset="utf-8"><body><output></output>
<script async src="/hold"></script><script type="module">
import {saveVersion,watchTranslationShelf,readShelf,draftIndex} from "/translationShelf";
import {translationGroups,comparisonPage,savedComparisonId} from "/translationGroups";
function check(value,message){if(!value)throw Error(message)}
try{
 const frame=document.createElement("iframe");
 const loaded=new Promise(resolve=>frame.onload=resolve);
 frame.src="/other";
 document.body.append(frame);
 await loaded;
 const other=frame.contentWindow.localStorage;
 const key="kevser-ceviri-taslagi:1497-grc";
 const draft={section:"I",source:"Bir",translation:"One",language:"English"};
 const first=saveVersion(localStorage,key,"a",draft);
 const events=[];
 const stop=watchTranslationShelf(window,document,key,"a",first.id,(rows,lost)=>events.push({rows,lost}));
 async function flush(){
   const done=new Promise(resolve=>{
     function mark(event){if(event.key==="marker"){window.removeEventListener("storage",mark);resolve()}}
     window.addEventListener("storage",mark);
   });
   other.setItem("marker",crypto.randomUUID());
   await done;
 }
 saveVersion(other,key,"b",draft);
 saveVersion(other,key,null,draft);
 saveVersion(other,key+"-b","a",draft);
 await flush();
 check(!events.length,"unrelated refresh");
 for(let i=0;i<7;i++)saveVersion(other,key,"a",{...draft,section:"II"+i});
 await flush();
 const rows=events.at(-1).rows;
 check(rows.length===8&&!events.at(-1).lost,"missing versions");
 const last=rows.at(-1);
 const target=savedComparisonId(rows,last.id,last.draft);
 check(comparisonPage(translationGroups("1497-grc",[],rows),target).page===1,"comparison");
 other.removeItem(first.id);
 await flush();
 check(events.at(-1).lost&&events.at(-1).rows.length===7,"removal");
 check(readShelf(localStorage,key,"b").length===1,"second member");
 check(draftIndex(localStorage,"a",[{id:"1497"}]).length===8,"edition index");
 stop();
 const count=events.length;
 saveVersion(other,key,"a",draft);
 await flush();
 check(events.length===count,"listener cleanup");
 document.querySelector("output").textContent="PASS";
}catch(error){document.querySelector("output").textContent=error.message}
finally{await fetch("/finish")}
</script>`;
let release,finished=false;
const server=createServer(({url},res)=>{
 if(url==="/hold"&&!finished){release=()=>res.end("");return}
 if(url==="/finish"){finished=true;release?.()}
 res.setHeader("Content-Type",modules.has(url)?"text/javascript":"text/html;charset=utf-8");
 res.end(url==="/"?page:modules.get(url)??"");
});
server.listen(0,"127.0.0.1");
await new Promise(r=>server.once("listening",r));
try{
 const {stdout}=await promisify(execFile)(process.env.CHROME_PATH||"C:/Program Files/Google/Chrome/Application/chrome.exe",
 ["--headless","--disable-background-networking","--no-first-run","--disable-extensions","--disable-gpu","--user-data-dir="+mkdtempSync(join(tmpdir(),"kevser-translation-")),"--dump-dom","http://127.0.0.1:"+server.address().port],{timeout:24000,windowsHide:true});
 assert.equal(stdout.match(/<output>(.*?)<\/output>/s)?.[1],"PASS");
}finally{server.close();server.closeAllConnections()}
