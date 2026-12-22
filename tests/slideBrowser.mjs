// No account, credentials, network services or real catalogue records required.
import {createServer} from "node:http";
import {readFileSync,mkdtempSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import assert from "node:assert/strict";

const moduleFile=readFileSync("app/lib/slideText.mjs");
const jszip=readFileSync(process.argv[2]||"node_modules/jszip/dist/jszip.min.js");
const page=`<!doctype html><meta charset="utf-8"><body><output></output>
<script src="/zip"></script><script async src="/hold"></script><script type="module">
import {slideOrder,slideBody} from "/draft";
try{
 const zip=new JSZip();
 const r="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
 zip.file("ppt/presentation.xml",'<presentation xmlns:x="'+r+'"><sldIdLst><sldId id="256" x:id="r2"/><sldId id="258" x:id="r1"/></sldIdLst></presentation>');
 const rels='<Relationships><Relationship Id="r1" Type="'+r+'/slide" Target="slides/slide1.xml"/><Relationship Id="r2" Type="'+r+'/slide" Target="/ppt/slides/slide2.xml"/></Relationships>';
 zip.file("ppt/_rels/presentation.xml.rels",rels);
 for(const n of [1,2,3])zip.file("ppt/slides/slide"+n+".xml",'<sld><p><r><t>Gül </t></r><r><t>'+n+'</t></r></p></sld>');
 const slides=await slideOrder(await JSZip.loadAsync(await zip.generateAsync({type:"arraybuffer",compression:"DEFLATE"})));
 const texts=await Promise.all(slides.map(slideBody));
 if(texts.join("|")!=="Gül 2|Gül 1")throw Error("wrong order or unused slide");
 for(const bad of [rels.replace('Id="r1"','Id="missing"'),rels.replace('Id="r2"','Id="r2" TargetMode="External"'),"<!DOCTYPE Relationships>"+rels]){
   zip.file("ppt/_rels/presentation.xml.rels",bad);
   if(await slideOrder(zip).then(()=>true,()=>false))throw Error("invalid relationships accepted");
 }
 document.querySelector("output").textContent="PASS"
}catch(err){document.querySelector("output").textContent=err.message}
finally{await fetch("/finish")}
</script>`;
let release;
const server=createServer(({url},res)=>{
 if(url==="/zip"){res.setHeader("Content-Type","text/javascript;charset=utf-8");res.end(jszip);return}
 if(url==="/hold"){release=()=>res.end("");return}
 if(url==="/finish")release?.();
 res.setHeader("Content-Type",url==="/draft"?"text/javascript":"text/html;charset=utf-8");
 res.end(url==="/"?page:url==="/draft"?moduleFile:"");
});
server.listen(0,"127.0.0.1");
await new Promise(r=>server.once("listening",r));
try{
 const {stdout}=await promisify(execFile)(process.env.CHROME_PATH||"C:/Program Files/Google/Chrome/Application/chrome.exe",
 ["--headless","--disable-background-networking","--no-first-run","--disable-extensions","--disable-gpu","--user-data-dir="+mkdtempSync(join(tmpdir(),"kevser-slides-")),"--dump-dom","http://127.0.0.1:"+server.address().port],{timeout:24000,windowsHide:true});
 assert.equal(stdout.match(/<output>(.*?)<\/output>/s)?.[1],"PASS");
 console.log("PASS · slide order, unused slides, text runs, invalid and external references");
}finally{server.close();server.closeAllConnections()}
