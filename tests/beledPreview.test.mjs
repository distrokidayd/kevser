import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {preview} from "../scripts/beledPreview.mjs";

const template=readFileSync(new URL("../design/suhuf.html",import.meta.url),"utf8");
const counts=JSON.parse(template.match(/const counts=(\[.*\]);/)[1])[0];
const rows=Object.entries(counts).flatMap(([day,n])=>Array.from({length:n},(_,i)=>
 '<h1>'+day+' Ocak 2022'+(i?' · '+(i+1):'')+'</h1><article id="p"><div class="main"><span class="label">1 Ocak 2022 · 07.48</span><p>Beled Suresi</p><a class="kaynak" href="https://youtu.be/abcdefghijk?t=92">Kaynak</a><a class="label" href="https://x.com/test/status/123">X</a></div></article>'));
const raw=',pages='+JSON.stringify(["title",...rows])+';throw Error()';
const quran=Array.from({length:20},(_,i)=>({chapter:90,verse:20-i,text:"<img>"}));
const video=Buffer.from("sample");
test("Beled örneği ayetleri sırayla ve kaynakları koruyarak gösterir",()=>{
 const html=preview(raw,{quran},video);
 assert.deepEqual([...html.matchAll(/<li><span>(\d+)<\/span>/g)].map(m=>Number(m[1])),Array.from({length:20},(_,i)=>i+1));
 assert.match(html,/&lt;img&gt;/);
 assert.doesNotMatch(html,/<script|<img>/);
 assert.ok(html.includes("https://youtu.be/abcdefghijk?t=92")&&html.includes("https://x.com/test/status/123"));
 assert.ok(html.includes("data:video/mp4;base64,"+video.toString("base64")));
});
test("Yanlış sûre veya eksik meal ile örnek üretilmez",()=>{
 assert.throws(()=>preview(raw.replaceAll("Beled","Yasin"),{quran},video),/doğrulanamadı/);
 assert.throws(()=>preview(raw,{quran:quran.slice(1)},video),/20 ayet/);
});
