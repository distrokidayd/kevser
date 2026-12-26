// Geometry check using the actual CSS with synthetic text and native controls.
import {readFileSync,mkdtempSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFileSync} from "node:child_process";
import assert from "node:assert/strict";
const css=readFileSync("app/components/readerBook.module.css","utf8");
const card=media=>`<article class="card"><div class="line"><span>1 · Görüntü aktarımı</span><span style="display:flex;flex-wrap:wrap;gap:5px"><strong style="padding:4px 7px">Seçim puanı 1280</strong><strong style="padding:4px 7px">Görünür yanıtlarla genel puan 1287</strong></span></div>
<div class="by">Örnek</div><h3>${"Başlık".repeat(20)}</h3>
${media?"<div>"+media+"</div>":""}<p class="${media?"caption":"excerpt"}">${"UzunYazı".repeat(90)}</p>
<div class="foot"><span>24 yanıt</span><button>Sayfayı büyüt</button></div></article>`;
const html=`<!doctype html><meta charset="utf-8"><style>${css}</style>
<div class="root"><div class="cards"><div class="cover">Kitap</div>
${card("")}${card("<video controls></video>")}${card("<audio controls></audio>")}</div>
<div class="gallery">${card("<img width=1200 height=800 alt='Görsel'>")}</div></div>
<output></output><script>
let ok=document.documentElement.scrollWidth<=innerWidth;
for(const badge of document.querySelectorAll(".line strong")){
 const bounds=badge.getBoundingClientRect(),card=badge.closest("article").getBoundingClientRect();
 ok=ok&&bounds.left>=card.left&&bounds.right<=card.right&&badge.scrollWidth<=badge.clientWidth;
}
for(const element of document.querySelectorAll("audio,video,img,.foot button")){
 const r=element.getBoundingClientRect(),c=element.closest("article").getBoundingClientRect();
 ok=ok&&r.left>=c.left&&r.right<=c.right&&r.width>80&&r.height>=44;
 if(element.matches("audio,video"))ok=ok&&getComputedStyle(element).touchAction==="auto"&&element.controls
}
document.querySelector("output").textContent=ok?"PASS":"FAIL";
</script>`;
const profile=mkdtempSync(join(tmpdir(),"kevser-card-"));
for(const width of [360,768,1366]){
 const result=execFileSync(process.env.CHROME_PATH||"C:/Program Files/Google/Chrome/Application/chrome.exe",
 ["--headless","--disable-background-networking","--no-first-run","--disable-extensions","--disable-gpu","--user-data-dir="+profile,"--window-size="+width+",900","--dump-dom","data:text/html;charset=utf-8,"+encodeURIComponent(html)],
 {timeout:20000,windowsHide:true,encoding:"utf8",stdio:["ignore","pipe","pipe"]});
 assert.equal(result.match(/<output>(.*?)<\/output>/)?.[1],"PASS",String(width));
 console.log("PASS",width);
}
