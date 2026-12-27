// node tests/memberDraftBrowser.mjs ../kevser-form-test/node_modules
// Isolated dependencies: react and react-dom 19.2.4, esbuild-wasm 0.25.12.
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
const html=readFileSync("public/kevser/katki.html");
const bundle=await build({plugins:[{name:"sessions",setup(build){
 build.onResolve({filter:/^(?:@clerk\/nextjs|.*\/LanguageContext)$/},()=>({path:"fake",namespace:"fixture"}));
 build.onLoad({filter:/.*/,namespace:"fixture"},()=>({contents:'export const useAuth=()=>window.auth,useLanguage=()=>({readingLanguage:"Türkçe",loadingLanguage:false})'}));
}}],bundle:true,write:false,nodePaths:[deps],jsx:"automatic",loader:{".js":"jsx",".module.css":"empty"},
 define:{"process.env.NODE_ENV":'"production"'},stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
import {createRoot} from "react-dom/client";
import Desk from "./app/components/ContributionDesk.js";
const root=createRoot(document.querySelector("main"));
const q=s=>document.querySelector(s),field=name=>q("[name="+name+"]");
const check=(v,msg)=>{if(!v)throw Error(msg)};
async function until(fn,msg){
 for(let n=0;n<200;n++){if(fn())return;await new Promise(r=>setTimeout(r,20))}
 throw Error(msg);
}
const frame=()=>q("iframe"),get=id=>frame()?.contentDocument?.getElementById(id);
window.fetch=async(path,opts)=>{
 check(path==="/api/create-contribution"&&!opts.method,"unexpected request");
 return Response.json({remaining:window.auth.userId==="A"?2:1,renewIn:60000});
};
async function enter(userId,sessionId){
 const old=frame();
 window.auth={userId,sessionId,isLoaded:true};
 root.render(<Desk key={JSON.stringify(["1-fa",userId,sessionId,"rubailer",false,false])}
 editionKey="1-fa" editions={[]} title="Rubailer" slug="rubailer"/>);
 await until(()=>frame()!==old&&get("store8")&&!get("store8").disabled&&document.body.innerText.includes((userId==="A"?2:1)+" / 3"),"session "+sessionId);
 check(!get("body6").value&&!get("title6").value,"stale body");
}
async function save(name){
 get("title6").value=name;get("body6").value="text "+name;
 get("store8").click();
 await until(()=>get("saved8").textContent.includes(name),"save "+name);
 check(get("saved8").options.length===1,"other member version");
}
async function read(name){
 await until(()=>get("saved8").options.length===1,"version missing");
 check(get("saved8").textContent.includes(name),"incorrect member");
 get("restore8").click();
 await until(()=>get("body6").value==="text "+name,"restore "+name);
}
async function run(){
 await enter("A","a1");await save("Alpha");
 get("body6").value="unsaved";
 await enter("B","b1");await save("Beta");
 await enter("A","a2");await read("Alpha");
 await enter("B","b2");await read("Beta");
}
const finish=msg=>{q("output").textContent=msg;navigator.sendBeacon("/finish")};
run().then(()=>finish("PASS"),e=>finish(e.message));
`}});
let release;
const server=createServer(({url},res)=>{
 if(url.startsWith("/kevser/katki.html?")){res.setHeader("Content-Type","text/html;charset=utf-8");return res.end(html)}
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
 ["--headless","--window-size="+(process.argv[3]||"1366,768"),"--no-first-run","--disable-background-networking","--disable-extensions","--disable-gpu","--user-data-dir="+profile.path,"--dump-dom","http://127.0.0.1:"+server.address().port],{windowsHide:true,timeout:25000});
 assert.equal(stdout.match(/<output>(.*?)<\/output>/s)?.[1],"PASS");
 console.log("PASS: separate member drafts, unsaved text and daily allowances");
}finally{server.close();server.closeAllConnections();profile.remove()}
