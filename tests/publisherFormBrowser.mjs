// node tests/publisherFormBrowser.mjs ../kevser-form-test/node_modules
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
const bundle=await build({bundle:true,write:false,nodePaths:[deps],jsx:"automatic",loader:{".js":"jsx"},
 define:{"process.env.NODE_ENV":'"production"'},stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
import {createRoot} from "react-dom/client";
import PublisherForm from "./app/components/PublisherForm.js";
const root=createRoot(document.querySelector("main"));
const q=s=>document.querySelector(s),field=name=>q("[name="+name+"]");
const check=(v,msg)=>{if(!v)throw Error(msg)};
async function until(fn,msg){
 for(let n=0;n<200;n++){if(fn())return;await new Promise(r=>setTimeout(r,20))}
 throw Error(msg);
}
let reads=0,sent=0,finished=0;
const user={id:"test",fullName:"Demo",primaryEmailAddress:{emailAddress:"test@example.invalid"}};
const render=sessionId=>root.render(<PublisherForm sessionId={sessionId} user={user} onSent={()=>finished++}/>);
window.fetch=async(path,options)=>{
 if(path==="/api/get-agreement"){
   if(++reads===2)return new Response("",{status:503});
   return Response.json({success:true,enabled:true,agreementText:reads===1?"Version A":"Version B"});
 }
 check(path==="/api/publisher/apply","unexpected request");
 const form=options.body;
 check(form.get("accepted")==="yes"&&form.get("reason")==="Test reason","missing consent");
 check(options.headers["x-kevser-session"]==="one","session");
 const first=sent===0;
 check(form.get("voice").name===(first?"one.wav":"two.wav"),"old audio");
 check(JSON.parse(form.get("agreementJson"))===(first?"Version A":"Version B"),"wrong contract");
 sent++;
 return first?Response.json({code:"AGREEMENT_CHANGED"},{status:409}):Response.json({success:true});
};
async function select(name){
 const bytes=new Uint8Array(1644),view=new DataView(bytes.buffer);
 for(const [i,s] of [[0,"RIFF"],[8,"WAVEfmt "],[36,"data"]])bytes.set(new TextEncoder().encode(s),i);
 for(const [i,v] of [[4,1636],[16,16],[24,8000],[28,16000],[40,1600]])view.setUint32(i,v,true);
 for(const [i,v] of [[20,1],[22,1],[32,2],[34,16]])view.setUint16(i,v,true);
 const list=new DataTransfer();
 list.items.add(new File([bytes],name,{type:"audio/wav"}));
 field("voice").files=list.files;
 field("voice").dispatchEvent(new Event("change",{bubbles:true}));
 await until(()=>!q("[type=submit]").disabled,"audio not ready");
}
async function run(){
 render("one");
 await until(()=>field("reason"),"form missing");
 field("reason").value="Test reason";
 field("accepted").click();
 await select("one.wav");
 q("[type=submit]").click();
 await until(()=>q("button[type=button]"),"retry missing");
 check(!field("voice")&&!field("accepted")&&!q("audio")&&q("[type=submit]").disabled,"old consent");
 q("button[type=button]").click();
 await until(()=>document.body.innerText.includes("Version B"),"new terms missing");
 check(field("reason").value==="Test reason"&&!field("accepted").checked&&!field("voice").files.length,"reset");
 await select("two.wav");
 q("[type=submit]").click();
 check(sent===1,"unchecked submission");
 field("accepted").click();
 q("[type=submit]").click();
 await until(()=>finished===1,"second submission");
 render("two");
 await until(()=>field("reason")?.value===""&&!q("audio"),"session reset");
 check(sent===2,"submission count");
}
const finish=msg=>{q("output").textContent=msg;navigator.sendBeacon("/finish")};
run().then(()=>finish("PASS"),e=>finish(e.message));
`}});
let release;
const server=createServer(({url},res)=>{
 if(url==="/hold"){release=()=>res.end("");return}
 if(url==="/finish"){release?.();return res.end()}
 if(url==="/bundle"){res.setHeader("Content-Type","text/javascript");return res.end(bundle.outputFiles[0].contents)}
 res.setHeader("Content-Type","text/html;charset=utf-8");
 res.end('<!doctype html><main></main><output></output><script async src="/hold"></script><script src="/bundle"></script>');
});
const profile=mkdtempDisposableSync(join(tmpdir(),"kevser-application-"));
try{
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const {stdout}=await promisify(execFile)(process.env.CHROME_PATH||"C:/Program Files/Google/Chrome/Application/chrome.exe",
 ["--headless","--no-first-run","--disable-background-networking","--disable-extensions","--disable-gpu","--user-data-dir="+profile.path,"--dump-dom","http://127.0.0.1:"+server.address().port],{windowsHide:true,timeout:25000});
 assert.equal(stdout.match(/<output>(.*?)<\/output>/s)?.[1],"PASS");
 console.log("PASS: contract retry, consent, replacement audio and session reset");
}finally{server.close();server.closeAllConnections();profile.remove()}
