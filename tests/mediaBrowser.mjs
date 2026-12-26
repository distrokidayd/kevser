// Run with node tests/mediaBrowser.mjs, optionally set CHROME_PATH.
import {createServer} from "node:http";
import {readFileSync,mkdtempSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import assert from "node:assert/strict";
const files={"/popularLibrary.mjs":readFileSync("app/lib/popularLibrary.mjs"),"/form":readFileSync("public/kevser/katki.html"),"/slot":readFileSync("app/lib/mediaSlot.mjs")};
for(const name of ["writtenDrafts","cardPreview","replyPages","languageNames"])files["/"+name+".mjs"]=readFileSync("app/lib/"+name+".mjs");
const page=`<!doctype html><meta charset="utf-8"><body><output></output>
<script async src="/hold"></script><script type="module">
import {mediaSlot,mediaIndex,watchMediaIndex,mediaDownload} from "/slot"
import {draftAccess,writtenSubmission,saveWritten,writtenList,readWritten} from "/writtenDrafts.mjs"
import {writtenCardPreview} from "/cardPreview.mjs"
import {replyPages} from "/replyPages.mjs"
let guest=false,preview
const frame=document.createElement("iframe")
const member="test",edition="246-fa"
let failed,mediaTarget,writtenTarget,unblock
window.onmessage=async e=>{
 if(e.source!==frame.contentWindow||e.origin!==location.origin)return
 let d=e.data
 if(d.type==="written-draft"&&d.action==="review"){
   try{
     const fields=writtenSubmission(d.draft)
     preview={card:writtenCardPreview(fields),pages:replyPages(fields.p_content,180),access:draftAccess(true,guest?null:member,d.action)}
   }catch(err){failed=err}
   return
 }
 if(d.type==="written-draft"&&guest){
   e.source.postMessage({type:"written-result",guest:true},location.origin)
   return
 }
 if(d.type==="written-draft")e.source.postMessage({type:"written-result",list:[],mediaTarget,...writtenTarget},location.origin)
 if(d.type==="media-draft"){
   try{
     if(d.action==="save")await new Promise(done=>unblock=done)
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
 frame.src="/form?book=Rubailer&langOption=Latina&n="+Math.random()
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
   let changes=0,latest
   const stop=watchMediaIndex(async()=>{
     changes++
     latest=await mediaIndex(member,[{id:"246",title:"Rubailer"}])
   })
   await open(tab)
   const name=tab===1?"sunum.pptx":"ses.wav"
   const dt=new DataTransfer()
   dt.items.add(new File(["test"],name,{type:tab===1?"application/octet-stream":"audio/wav"}))
   field("title6").value="Başlık"
   field("file6").files=dt.files
   field("file6").dispatchEvent(new Event("change"))
   unblock=null
   field("save11").click()
   await wait(()=>unblock,"delayed save")
   const mode=frame.contentDocument.querySelector(".modes button")
   expect(mode.disabled&&field("record6").disabled,"disable during save")
   mode.click()
   frame.contentWindow.postMessage({type:"written-result",fromProfile:true,list:[]},location.origin)
   await wait(()=>!field("waiting12").hidden,"pending link during save")
   expect(field("jump12").disabled&&field("write6").hidden,"hold tab")
   field("stay12").click()
   field("title6").value="Yeni başlık"
   unblock()
   await wait(()=>field("info11").textContent.includes(name),"save")
   expect(!mode.disabled&&!field("record6").disabled&&field("msg11").textContent.includes("Son değişiklikleri"),"dirty save")
   const read={action:"read",tab}
   for(const [u,b] of [["other",edition],[member,"246-en"]])expect(!(await mediaSlot(u,b,read)).exists,"scope")
   const catalog=[{id:"246",title:"Rubailer"}]
   const index=await mediaIndex(member,catalog)
   expect(index.length===1&&index[0].mediaTab===tab&&!index[0].blob,"profile")
   expect(!(await mediaIndex("another",catalog)).length,"member isolation")
   await wait(()=>latest?.[0]?.version===index[0].version,"live profile save")
   const file=await mediaDownload(member,index[0])
   expect(await file.blob.text()==="test"&&file.name==="Kevser-"+name,"download exact file")
   const blocked=async(owner,draft)=>mediaDownload(owner,draft).then(()=>false,()=>true)
   expect(await blocked("other",index[0]),"download member isolation")
   expect(await blocked(member,{...index[0],edition:"246-en"}),"download edition isolation")
   const target={tab,version:index[0].version}
   await open(tab,target)
   expect(field("msg11").textContent.includes("Profildeki"),"linked tab")
   field("body6").value="Korunmalı"
   field("read11").click()
   await wait(()=>field("title6").value==="Başlık","restore")
   expect(field("body6").value==="Korunmalı"&&field("download6").download===name,"restore fields")
   read.version=index[0].version
   const {row,info}=await mediaSlot(member,edition,read)
   expect(await row.blob.text()==="test","bytes")
   await mediaSlot(member,edition,{action:"save",tab,...row,version:info.version,name:"new-"+name})
   expect(await blocked(member,index[0]),"no replacement download")
   await wait(()=>latest?.[0]?.version!==index[0].version,"live profile update")
   field("remove11").click()
   await wait(()=>field("msg11").textContent.includes("başka bir sekmede"),"conflict")
   const stale=await mediaSlot(member,edition,read)
   expect(stale.conflict&&!stale.row&&stale.info.name==="new-"+name,"stale read and delete")
   expect(!(await mediaSlot(member,edition,{action:"read",tab})).row,"missing version")
   const next=await mediaSlot(member,edition,{...read,version:stale.info.version})
   expect(next.row.name==="new-"+name,"confirmed read")
   field("remove11").click()
   await wait(()=>field("read11").hidden,"remove")
   expect(!(await mediaSlot(member,edition,read)).exists,"remove persisted")
   expect(!(await mediaIndex(member,catalog)).length,"removed from index")
   await wait(()=>latest?.length===0,"live profile delete")
   expect(changes===3,"only committed changes")
   expect(await blocked(member,index[0]),"no removed download")
   stop()
   await open(tab,target)
   expect(field("msg11").textContent.includes("silinmiş"),"deleted link")
 }
 const w=frame.contentWindow
 w.postMessage({type:"written-result",preferredLanguage:"Latina"},location.origin)
 await wait(()=>field("lang6").value==="Latina","profile language")
 field("lang6").value="Türkçe"
 field("lang6").dispatchEvent(new Event("change"))
 w.postMessage({type:"written-result",preferredLanguage:"English"},location.origin)
 const long="Rubailer ve okur. ".repeat(1200)
 field("body6").value=long
 mediaTarget=null
 writtenTarget={fromProfile:true,version:"v12",list:[{version:"v12",time:1,title:"Kopya"}]}
 w.lock6(true)
 w.postMessage({type:"written-result",...writtenTarget},location.origin)
 await wait(()=>!field("waiting12").hidden,"link pending")
 expect(field("jump12").disabled&&field("write6").hidden,"recording protected")
 w.lock6(false)
 expect(field("write6").hidden,"stay after recording")
 field("jump12").click()
 await wait(()=>!field("write6").hidden&&field("saved8").value==="v12","jump")
 expect(field("body6").value===long,"long text retained")
 expect(field("lang6").value==="Türkçe","manual language retained")
 w.confirm=()=>false
 w.postMessage({type:"written-result",draft:{body:"değişiklik"}},location.origin)
 await wait(()=>field("message8").textContent.includes("korundu"),"cancel")
 expect(field("body6").value===long,"cancel preserves long text")
 field("title6").value="Gül ve vakit"
 field("desc6").value="Bir okuma notu"
 field("submit9").click()
 await wait(()=>preview,"review")
 expect(preview.access==="member"&&preview.card.heading==="Gül ve vakit"&&preview.card.copy==="Bir okuma notu","card fields")
 expect(preview.pages.length===20&&preview.pages.join("")===long,"complete text")
 const version=saveWritten(localStorage,member,edition,w.snapshot8(),[])
 const list=writtenList(localStorage,member,edition)
 w.postMessage({type:"written-result",list,version,fromProfile:true},location.origin)
 await wait(()=>field("saved8").value===version,"profile version")
 const second=saveWritten(localStorage,member,edition,{...w.snapshot8(),title:"Başka sürüm"},[])
 w.postMessage({type:"written-result",refreshOnly:true,list:writtenList(localStorage,member,edition)},location.origin)
 await wait(()=>field("saved8").options.length===2,"version refresh")
 expect(field("saved8").value===version&&field("body6").value===long,"preserved form")
 w.confirm=()=>true
 w.postMessage({type:"written-result",draft:readWritten(localStorage,member,edition,second,[])},location.origin)
 await wait(()=>field("title6").value==="Başka sürüm","restore saved form")
 guest=true;preview=null
 frame.src="/form?book=Rubailer&guest=1"
 await new Promise(resolve=>frame.onload=resolve)
 await wait(()=>!field("guest8").hidden,"guest form")
 expect(field("draft8").hidden&&field("saved8").options.length===0&&!field("body6").value,"no member data")
 const guestPassage={kind:"Yorum",title:"",otherKind:"",summary:"",body:"Okur seçimi",scope:"other",section:"VII",links:[],ranges:[],language:"Türkçe"}
 frame.contentWindow.postMessage({type:"written-result",guestPassage},location.origin)
 await wait(()=>field("body6").value==="Okur seçimi","guest passage")
 expect(field("place6").value==="VII"&&field("draft8").hidden,"guest section")
 frame.contentWindow.confirm=()=>false
 frame.contentWindow.postMessage({type:"written-result",guestPassage:{...guestPassage,body:"Yeni"}},location.origin)
 await wait(()=>field("guestMessage8").textContent.includes("korundu"),"guest decline")
 expect(field("body6").value==="Okur seçimi","preserved guest text")
 const guestMode=i=>frame.contentDocument.querySelectorAll(".modes button")[i].click()
 for(const tab of [1,2]){
   guestMode(tab)
   const dt=new DataTransfer()
   dt.items.add(new File(["demo"],tab===1?"test.pptx":"test.wav"))
   field("file6").files=dt.files
   field("file6").dispatchEvent(new Event("change"))
   const send=()=>frame.contentWindow.postMessage({type:"written-result",guestPassage:{...guestPassage,body:"Alıntı "+tab}},location.origin)
   const previous=field("body6").value
   send()
   await wait(()=>!field("pendingGuest").hidden,"pending guest")
   field("discardGuest").click()
   expect(field("pendingGuest").hidden&&field("body6").value===previous,"cancel preserves draft")
   send()
   await wait(()=>!field("pendingGuest").hidden,"second guest copy")
   frame.contentWindow.confirm=()=>true
   field("acceptGuest").click()
   expect(!field("write6").hidden&&field("body6").value==="Alıntı "+tab,"transfer to writing")
   guestMode(tab)
   expect(!field("download6").hidden,"guest media remains")
   guestMode(0)
 }
 field("title6").value="Misafir"
 field("body6").value=long
 field("guestCard8").click()
 await wait(()=>preview,"guest review")
 expect(preview.access==="preview"&&preview.card.heading==="Misafir"&&preview.pages.join("")===long,"guest card")
 expect(writtenList(localStorage,member,edition).length===2,"guest did not save")
 document.querySelector("output").textContent="PASS"
}catch(e){document.querySelector("output").textContent=e.message}
finally{await fetch("/finish")}
</script>`
let release;
const server=createServer(({url},res)=>{
 const path=url.split("?")[0];
 if(path==="/hold"){release=()=>res.end("");return}
 if(path==="/finish")release?.();
 res.setHeader("Content-Type",path==="/slot"||path.endsWith(".mjs")?"text/javascript":"text/html;charset=utf-8");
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
