// Run only local fixtures. No server, credentials or external database required.
import {spawnSync} from "node:child_process";
import {readdirSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {resolve} from "node:path";
const root=fileURLToPath(new URL("../",import.meta.url));
const browserOnly=process.argv[2]==="--browser";
const pg=!browserOnly&&process.argv[2]?[resolve(process.argv[2])]:[];
const cases=["previewDatabase","classicAcquisition","editionMembers","publisherReview","qualifiedSelection",
 "readerRelations","readerMessages.memory","replyAuthor","replyVote","reviewApplication","sealRights","selectionRounds",
 "submitPublisher","targetSeal","voteCandles","writtenSections"];
const unit=readdirSync(resolve(root,"tests")).filter(n=>n.endsWith(".test.mjs")).sort();
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>/^(systemroot|path|temp|tmp|userprofile|home|lang|tz)$/i.test(k)));
function run(name,args){
 const result=spawnSync(process.execPath,args,{cwd:root,env,encoding:"utf8",timeout:150000,maxBuffer:8*1024*1024});
 if(result.status!==0){
   console.error(name,result.error?.message||result.signal||result.status);
   console.error((result.stdout||"").slice(-1800),(result.stderr||"").slice(-1600));
   process.exitCode=1;
 }else console.log(name,"OK");
}
if(browserOnly){
 const {mkdtempDisposableSync}=await import("node:fs");
 const {tmpdir}=await import("node:os");
 if(!mkdtempDisposableSync)throw Error("Tarayıcı denetimi için Node 24.4 veya üstü gerekiyor.");
 const scratch=mkdtempDisposableSync(resolve(tmpdir(),"kevser-browser-"));
 try{
   for(const key of Object.keys(env))if(/^(tmp|temp|tmpdir)$/i.test(key))delete env[key];
   env.TEMP=env.TMP=env.TMPDIR=scratch.path;
   if(process.env.CHROME_PATH)env.CHROME_PATH=process.env.CHROME_PATH;
   for(const name of ["cardLayout","catalogBrowser","mediaBrowser","translationBrowser","slideBrowser","studioDraftBrowser"])
     run(name,["tests/"+name+".mjs",...(["slideBrowser","studioDraftBrowser"].includes(name)&&process.argv[3]?[resolve(process.argv[3])]:[])]);
 }finally{scratch.remove()}
}else{
run("Unit",["--test",...unit.map(n=>"tests/"+n),"tests/writtenDrafts.mjs"]);
for(const name of cases)run(name,["tests/"+name+".mjs",...pg]);
run("previewDatabase upgrade",["tests/previewDatabase.mjs",...pg,"--upgrade"]);
}
