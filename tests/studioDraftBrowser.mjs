// No account, credentials, network services or real catalogue records required.
import {createServer} from "node:http";
import {readFileSync,mkdtempSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import assert from "node:assert/strict";

const moduleFile=readFileSync("app/lib/studioDrafts.mjs");
const page=`<!doctype html><meta charset="utf-8"><body><output></output>
<script async src="/hold"></script><script type="module">
import {studioIndex,saveStudioDraft,readStudioDraft,deleteStudioDraft} from "/draft";
function check(value,message){if(!value)throw Error(message)}
const owner="publisher",edition="246-en";
const source=new File(["original"],"246.epub",{type:"application/epub+zip"});
const save=(title,work=edition)=>saveStudioDraft(owner,{edition:work,title,filename:source.name,chapter:3,page:2},
 new Blob([source,"-",title],{type:source.type}));
try{
 const first=await save("one"),second=await save("two");
 const other=await save("three","246-fa");
 check((await studioIndex(owner)).length===3,"version history");
 check((await studioIndex("other")).length===0,"private index");
 const restored=await readStudioDraft(owner,first);
 check(restored.meta.chapter===3&&restored.meta.page===2,"position");
 check(await restored.file.text()==="original-one","restore bytes");
 check(await source.text()==="original","source unchanged");
 for(const [member,row] of [["other",first],[owner,{...first,edition:"246-fa"}]]){
   let denied=false;
   try{await readStudioDraft(member,row)}catch{denied=true}
   check(denied,"scope");
 }
 await deleteStudioDraft(owner,first);
 check((await studioIndex(owner)).length===2,"delete one version");
 check(await (await readStudioDraft(owner,second)).file.text()==="original-two","other version");
 check(await (await readStudioDraft(owner,other)).file.text()==="original-three","other edition");
 document.querySelector("output").textContent="PASS"
}catch(err){document.querySelector("output").textContent=err.message}
finally{await fetch("/finish")}
</script>`;
let release;
const server=createServer(({url},res)=>{
 if(url==="/hold"){release=()=>res.end("");return}
 if(url==="/finish")release?.();
 res.setHeader("Content-Type",url==="/draft"?"text/javascript":"text/html;charset=utf-8");
 res.end(url==="/"?page:url==="/draft"?moduleFile:"");
});
server.listen(0,"127.0.0.1");
await new Promise(r=>server.once("listening",r));
try{
 const {stdout}=await promisify(execFile)(process.env.CHROME_PATH||"C:/Program Files/Google/Chrome/Application/chrome.exe",
 ["--headless","--disable-background-networking","--no-first-run","--disable-extensions","--disable-gpu","--user-data-dir="+mkdtempSync(join(tmpdir(),"kevser-studio-")),"--dump-dom","http://127.0.0.1:"+server.address().port],{timeout:24000,windowsHide:true});
 assert.equal(stdout.match(/<output>(.*?)<\/output>/s)?.[1],"PASS");
 console.log("PASS · EPUB snapshot bytes, position, member, edition, versions and deletion");
}finally{server.close();server.closeAllConnections()}
