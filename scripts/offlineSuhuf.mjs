import {readFileSync,writeFileSync,realpathSync,statSync,readdirSync} from "node:fs";
import {resolve,relative,isAbsolute,extname,dirname} from "node:path";
import {pathToFileURL} from "node:url";
import {runInNewContext} from "node:vm";

// Run only the repository's reader definitions. Source volumes enter extractBook as data.
const template=readFileSync(new URL("../design/suhuf.html",import.meta.url),"utf8");
const definitions=template.split("<script>")[1].split("restore();if(web)")[0];
const stub=()=>({addEventListener(){}});
const reader=runInNewContext(definitions+"\n;({extractBook,verseIndex,mediaIndex,surahTitle,sourceLink,threadRows,plain})",{
 URL,document:{getElementById:stub,querySelector:stub,addEventListener(){},createElement:()=>({setAttribute(){}})}
});

export function beledPost(raw){
 const {index,rows}=reader.extractBook(raw);
 if(index!==0)throw Error("Ocak cildi gerekli.");
 for(const article of rows[1].split(/<article [^>]*>/).slice(1)){
  for(const {html} of reader.threadRows(article)){
   const stamp=reader.plain(html.match(/<span class="label">([^<]+)/)?.[1]||"");
   const text=reader.plain(html.match(/<p>([^<]+)<\/p>/)?.[1]||"");
   if(stamp!=="1 Ocak 2022 · 07.48"||reader.surahTitle(text)!=="beled")continue;
   const links=[...html.matchAll(/<a class="(?:label|kaynak)"[^>]*>[^<]*<\/a>/g)].map(m=>reader.sourceLink(m[0])).filter(Boolean);
   const youtube=links.find(a=>a.textContent.startsWith("YouTube"))?.href;
   const post=links.find(a=>a.textContent.startsWith("X’"))?.href;
   if(youtube&&post)return {stamp,text,youtube,post};
  }
 }
 throw Error("Beled gönderisi doğrulanamadı.");
}

export function surahCatalog(base){
 const folder=resolve(base,"Köhne Kandil");
 const records=JSON.parse(readFileSync(resolve(base,"Köhne Kandil - sûre kayıtları.json"),"utf8").replace(/^\uFEFF/,""));
 const files=readdirSync(folder).filter(file=>/^\d{3} - [\p{L}’' -]+\.mp4$/u.test(file)).sort();
 if(files.length!==114)throw Error("114 sûre videosu bulunamadı.");
 return files.map((file,i)=>{
   const path=resolve(folder,file),stat=statSync(path);
   if(Number(file.slice(0,3))!==i+1||!stat.isFile()||!stat.size)throw Error("Sûre dosyalarını kontrol edin.");
   const key=reader.surahTitle(file.slice(6,-4)+" Suresi");
   if(!key)throw Error("Sûre ismi okunamadı.");
   const bytes=readFileSync(path),offset=bytes.indexOf("mvhd");
   if(offset<4||offset+36>bytes.length)throw Error("MP4 süresi doğrulanamadı.");
   const seconds=bytes[offset+4]?Number(bytes.readBigUInt64BE(offset+28))/bytes.readUInt32BE(offset+24):
     bytes.readUInt32BE(offset+20)/bytes.readUInt32BE(offset+16);
   const ids=records.filter(r=>/^[\w-]{11}$/.test(r.id)&&reader.surahTitle(r.title)===key&&Math.abs(r.duration-seconds)<3).map(r=>r.id);
   // The separately supplied recording for chapter 41 isn't in the channel list.
   if(key==="fussilet"&&i===40&&Math.abs(seconds-835)<3)ids.push("Qk3Jx0j7fa8");
   if(!ids.length)throw Error("Video kaydı doğrulanamadı: "+file);
   return {key,file,ids};
 });
}

export function packSuhuf(books,mediaBytes,surahs=null){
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
 const data=JSON.stringify({volumes,media,surahs}).replaceAll("<","\\u003c");
 const policy='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src blob:; media-src blob:; base-uri \'none\'; form-action \'none\'">';
 return template.replace('<meta charset="utf-8">',m=>m+(surahs?policy.replace("media-src blob:","media-src blob: file:"):policy))
   .replace("<!--LOCAL_BUNDLE-->",()=>'<script type="application/json" id="localBundle">'+data+'</script>');
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [folder,output,mode]=process.argv.slice(2);
 if(!folder||!output||extname(output)!==".html")throw Error("Kaynak klasör ve yeni HTML dosyası belirtin.");
 const base=realpathSync(folder);
 if(mode&&mode!=="--sureler")throw Error("Bilinmeyen seçenek.");
 if(mode&&realpathSync(dirname(output))!==base)throw Error("Video bağlantılı kitap kaynak klasöründe olmalıdır.");
 const surahs=mode?surahCatalog(base):null;
 const books=["Ocak 2022 - Kitap.html","1-10 Eylül 2026 - Kitap.html"].map(file=>readFileSync(resolve(base,file),"utf8"));
 const html=packSuhuf(books,file=>{
   const target=realpathSync(resolve(base,file)),path=relative(base,target);
   if(isAbsolute(path)||path.startsWith("..")||!statSync(target).isFile())throw Error("Geçersiz dosya yolu.");
   return readFileSync(target);
 },surahs);
 writeFileSync(output,html,{flag:"wx"});
 console.log("Çevrimdışı kopya hazır · "+Buffer.byteLength(html)+" bayt");
}
