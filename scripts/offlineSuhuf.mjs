import {readFileSync,writeFileSync,realpathSync,statSync} from "node:fs";
import {resolve,relative,isAbsolute,extname} from "node:path";
import {pathToFileURL} from "node:url";
import {runInNewContext} from "node:vm";

// Run only the repository's reader definitions. Source volumes enter extractBook as data.
const template=readFileSync(new URL("../design/suhuf.html",import.meta.url),"utf8");
const definitions=template.split("<script>")[1].split("restore();if(web)")[0];
const stub=()=>({addEventListener(){}});
const reader=runInNewContext(definitions+"\n;({extractBook,verseIndex,mediaIndex})",{
 document:{getElementById:stub,querySelector:stub,addEventListener(){}}
});

export function packSuhuf(books,mediaBytes){
 const volumes=[],media=Object.create(null);
 for(const raw of books){
  const {index,rows,appendix}=reader.extractBook(raw);
  if(volumes[index])throw Error("Aynı cilt iki kez seçildi.");
  volumes[index]={rows,appendix,verses:[...reader.verseIndex(raw)]};
  for(const {path} of reader.mediaIndex(rows).refs.values()){
   if(Object.hasOwn(media,path))continue;
   const bytes=mediaBytes(path);
   if(!bytes?.length)throw Error("Eksik yerel medya dosyası.");
   media[path]=bytes.toString("base64");
  }
 }
 if(!volumes[0]||!volumes[1])throw Error("İki cilt de gerekli.");
 const data=JSON.stringify({volumes,media}).replaceAll("<","\\u003c");
 const policy='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src blob:; media-src blob:; base-uri \'none\'; form-action \'none\'">';
 return template.replace('<meta charset="utf-8">',m=>m+policy)
   .replace("<!--LOCAL_BUNDLE-->",()=>'<script type="application/json" id="localBundle">'+data+'</script>');
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [folder,output]=process.argv.slice(2);
 if(!folder||!output||extname(output)!==".html")throw Error("Kaynak klasör ve yeni HTML dosyası belirtin.");
 const base=realpathSync(folder);
 const books=["Ocak 2022 - Kitap.html","1-10 Eylül 2026 - Kitap.html"].map(file=>readFileSync(resolve(base,file),"utf8"));
 const html=packSuhuf(books,file=>{
   const target=realpathSync(resolve(base,file)),path=relative(base,target);
   if(isAbsolute(path)||path.startsWith("..")||!statSync(target).isFile())throw Error("Geçersiz dosya yolu.");
   return readFileSync(target);
 });
 writeFileSync(output,html,{flag:"wx"});
 console.log("Çevrimdışı kopya hazır · "+Buffer.byteLength(html)+" bayt");
}
