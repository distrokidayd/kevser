// Run with node tests/mediaBrowser.mjs, optionally set CHROME_PATH.
import {createServer} from "node:http";
import {readFileSync,mkdtempSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import assert from "node:assert/strict";
const files={"/form":readFileSync("public/kevser/katki.html"),"/slot":readFileSync("app/lib/mediaSlot.mjs")};
const page=`<!doctype html><meta charset="utf-8"><body><output></output>
<script async src="/hold"></script><script type="module">
import {mediaSlot,mediaIndex} from "/slot"
const frame=document.createElement("iframe")
const member="test",edition="246-fa"
let failed,mediaTarget
window.onmessage=async e=>{
 if(e.source!==frame.contentWindow||e.origin!==location.origin)return
 let d=e.data
 if(d.type==="written-draft")e.source.postMessage({type:"written-result",list:[],mediaTarget},location.origin)
 if(d.type==="media-draft"){
   try{
     let result=await mediaSlot(member,edition,d)
     e.source.postMessage({type:"media-result",id:d.id,tab:d.tab,...result},location.origin)
   }catch(err){failed=err}
 }
}
const field=id=>frame.contentDocument.getElementById(id)
async function wait(check,label){
 for(let i=0;i<150;i++){
   if(failed)throw failed
   if(check())return
   await new Promise(r=>setTimeout(r,30))
 }
 throw Error(label+" "+field("msg11")?.textContent)
}
async function open(tab,target){
 mediaTarget=target
 frame.src="/form?book=Rubailer&n="+Math.random()
 await new Promise(resolve=>frame.onload=resolve)
 frame.contentWindow.confirm=()=>true
 await wait(()=>field("draft8")?.dataset.ready==="yes","init")
 if(!target)frame.contentDocument.querySelectorAll(".modes button")[tab].click()
 await wait(()=>!field("media11").hidden&&field("msg11").textContent!=="İşleniyor…","check")
}
function expect(x,msg){if(!x)throw Error(msg)}
try{
 document.body.append(frame)
 for(const tab of [1,2]){
   await open(tab)
   const name=tab===1?"sunum.pptx":"ses.wav"
   const dt=new DataTransfer()
   dt.items.add(new File(["test"],name,{type:tab===1?"application/octet-stream":"audio/wav"}))
   field("title6").value="Başlık"
   field("file6").files=dt.files
   field("file6").dispatchEvent(new Event("change"))
   field("save11").click()
   await wait(()=>field("info11").textContent.includes(name),"save")
   const read={action:"read",tab}
   for(const [u,b] of [["other",edition],[member,"246-en"]])expect(!(await mediaSlot(u,b,read)).exists,"scope")
   const catalog=[{id:"246",title:"Rubailer"}]
   const index=await mediaIndex(member,catalog)
   expect(index.length===1&&index[0].mediaTab===tab&&!index[0].blob,"profile")
   expect(!(await mediaIndex("another",catalog)).length,"member isolation")
   const target={tab,version:index[0].version}
   await open(tab,target)
   expect(field("msg11").textContent.includes("Profildeki"),"linked tab")
   field("body6").value="Korunmalı"
   field("read11").click()
   await wait(()=>field("title6").value==="Başlık","restore")
   expect(field("body6").value==="Korunmalı"&&field("download6").download===name,"restore fields")
   const {row,info}=await mediaSlot(member,edition,read)
   expect(await row.blob.text()==="test","bytes")
   await mediaSlot(member,edition,{action:"save",tab,...row,version:info.version,name:"new-"+name})
   field("remove11").click()
   await wait(()=>field("msg11").textContent.includes("başka bir sekmede"),"conflict")
   expect((await mediaSlot(member,edition,read)).row.name==="new-"+name,"stale delete")
   field("remove11").click()
   await wait(()=>field("read11").hidden,"remove")
   expect(!(await mediaSlot(member,edition,read)).exists,"remove persisted")
   expect(!(await mediaIndex(member,catalog)).length,"removed from index")
   await open(tab,target)
   expect(field("msg11").textContent.includes("silinmiş"),"deleted link")
 }
 document.querySelector("output").textContent="PASS"
}catch(e){document.querySelector("output").textContent=e.message}
finally{await fetch("/finish")}
</script>`
let release;
const server=createServer(({url},res)=>{
 const path=url.split("?")[0];
 if(path==="/hold"){release=()=>res.end("");return}
 if(path==="/finish")release?.();
 res.setHeader("Content-Type",path==="/slot"?"text/javascript":"text/html;charset=utf-8");
 res.end(path==="/"?page:files[path]||"");
});
server.listen(0,"127.0.0.1");
await new Promise(r=>server.once("listening",r));
try{
 const {stdout}=await promisify(execFile)(process.env.CHROME_PATH||"C:/Program Files/Google/Chrome/Application/chrome.exe",
 ["--headless","--disable-background-networking","--no-first-run","--disable-extensions","--disable-gpu","--user-data-dir="+mkdtempSync(join(tmpdir(),"kevser-media-")),"--dump-dom","http://127.0.0.1:"+server.address().port],{timeout:24000,windowsHide:true});
 assert.equal(stdout.match(/<output>(.*?)<\/output>/s)?.[1],"PASS");
 console.log("PASS · media iframe + IndexedDB");
}finally{server.close();server.closeAllConnections()}
