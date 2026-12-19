import {readFileSync,writeFileSync} from "node:fs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {beledPost,surahCatalog} from "./offlineSuhuf.mjs";

const escape=value=>value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
export function preview(raw,translation,video){
 const data=beledPost(raw);
 const lines=translation.quran.filter(v=>v.chapter===90).sort((a,b)=>a.verse-b.verse);
 if(lines.length!==20||lines.some((v,i)=>v.verse!==i+1||typeof v.text!=="string"||!v.text.trim()))
  throw Error("Beled sûresi için 20 ayet gerekli.");
 const values={...Object.fromEntries(Object.entries(data).map(([key,value])=>[key,escape(value)])),
   lines:lines.map(v=>'<li><span>'+v.verse+'</span><p>'+escape(v.text)+'</p></li>').join(""),
   video:video.toString("base64")};
 return readFileSync(new URL("../design/beled.html",import.meta.url),"utf8")
   .replace(/\{\{(text|stamp|youtube|post|lines|video)\}\}/g,(_,key)=>values[key]);
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [base,output]=process.argv.slice(2);
 const recording=surahCatalog(base)[89];
 if(recording.key!=="beled")throw Error("90. sûre eşleşmedi.");
 const source=readFileSync(resolve(base,"Ocak 2022 - Kitap.html"),"utf8");
 const translation=JSON.parse(readFileSync(resolve(base,"kitap-bulac.json"),"utf8").replace(/^\uFEFF/,""));
 const video=readFileSync(resolve(base,"Köhne Kandil",recording.file));
 writeFileSync(output,preview(source,translation,video),{flag:"wx"});
}
