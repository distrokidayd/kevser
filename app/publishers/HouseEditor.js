"use client";
import {useState} from "react";
import {useAuth} from "@clerk/nextjs";
import {languageNames} from "../lib/languageNames.mjs";
import {themes,publishHouse} from "../lib/house.mjs";
import HouseView from "./HouseView";
import s from "./house.module.css";

export default function Editor({account,session,initial,lang,save,revision,id,published}){
 const auth=useAuth();
 const [draft,set]=useState(initial),[rev,version]=useState(revision),[live,status]=useState(published),[key,identify]=useState(id);
 const [busy,lock]=useState(false),[message,notify]=useState("");
 if(!auth.isLoaded)return null;
 if(auth.userId!==account||auth.sessionId!==session)return <p>Oturum değişti. Lütfen yeniden giriş yapın.</p>;
 function change(fields){set({...draft,...fields});notify("")}
 function update(i,fields){change({books:draft.books.map((b,j)=>i===j?{...b,...fields}:b)})}
 async function commit(action){
  if(busy||action==="hide"&&!confirm("Sayfa ve kitaplar Okur Alanı’ndan kaldırılsın mı?"))return;
  lock(true);
  try{
   const r=await save(action==="hide"?null:draft,rev,action);
   if(r.error)return notify(r.error);
   version(r.revision);identify(r.id);
   if(action!=="draft")status(action==="publish");
   notify({draft:"Taslak kaydedildi. Okurların gördüğü sayfa değişmedi.",publish:"Sayfa ve Okur Alanı güncellendi.",hide:"Sayfa yayından kaldırıldı."}[action]);
  }catch{notify("Kayıt doğrulanamadı. Bağlantınızı kontrol edin.")}finally{lock(false)}
 }
 return <main className={s.page}>
 <a href={"/"+lang+"/studyo"}>← Yayıncı stüdyosu</a>
 <h1>Yayınevi sayfam</h1>
 <div className={s.grid}><section>
 <fieldset disabled={busy}>
 <label>Yayınevi adı<input maxLength={70} value={draft.name} onChange={e=>change({name:e.target.value})}/></label>
 <label>Hakkımızda<textarea rows={4} maxLength={1200} value={draft.about} onChange={e=>change({about:e.target.value})}/></label>
 <div className={s.actions}>{Object.keys(themes).map((k,i)=><button key={k} aria-pressed={k===draft.theme} style={{background:themes[k]}} onClick={()=>change({theme:k})}>{k===draft.theme?"✓ ":""}{["Zümrüt","Lacivert","Bordo"][i]}</button>)}</div>
 <h2>Kitaplarım</h2>
 <p>İşaretli kitaplar sayfayı yayımladığınızda hem yayınevinizin rafında hem ortak Okur Alanı’nda görünür.</p>
 {draft.books.map((b,i)=><article className={s.card} key={b.id}>
 <label>Kitap adı<input maxLength={100} value={b.title} onChange={e=>update(i,{title:e.target.value})}/></label>
 <label>Yazar<input maxLength={80} value={b.author} onChange={e=>update(i,{author:e.target.value})}/></label>
 <div className={s.pair}>
 <label>Tür<input maxLength={40} value={b.genre} onChange={e=>update(i,{genre:e.target.value})}/></label>
 <label>Çevirmen<input maxLength={80} value={b.translator} onChange={e=>update(i,{translator:e.target.value})}/></label>
 <label>Dil<select value={b.language} onChange={e=>update(i,{language:e.target.value})}>{Object.entries(languageNames).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
 <label>Baskı<input type="number" min="1" max="999" value={b.number||""} onChange={e=>update(i,{number:Number(e.target.value)})}/></label>
 </div>
 <label><input type="checkbox" checked={b.visible} onChange={e=>update(i,{visible:e.target.checked})}/> Yayımlandığında rafta göster</label>
 <button className={s.light} onClick={()=>{if(confirm("Kitap taslak listesinden çıkarılsın mı? Geçici olarak gizlemek için rafta göster işaretini kaldırabilirsiniz."))change({books:draft.books.filter(x=>x.id!==b.id)})}}>Listeden çıkar</button>
 </article>)}
 <button disabled={draft.books.length>=250} onClick={()=>change({books:[...draft.books,{id:crypto.randomUUID().replaceAll("-",""),title:"",author:"",genre:"",translator:"",number:1,language:"tr",visible:true}]})}>＋ Kitap ekle</button>
 <div className={s.bar}><div className={s.actions}>
 <button className={s.light} onClick={()=>commit("draft")}>Taslağı kaydet</button>
 <button onClick={()=>commit("publish")}>{live?"Yayını güncelle":"Sayfayı yayımla"}</button>
 {live&&<button className={s.light} onClick={()=>commit("hide")}>Yayından kaldır</button>}</div>
 <div role="status">{busy?"Kaydediliyor…":message}</div></div>
 </fieldset></section>
 <aside><div className={s.actions}><b>Canlı önizleme</b>{live&&<a href={"/"+lang+"/publishers/"+key} target="_blank" rel="noreferrer">Yayındaki sayfayı aç ↗</a>}</div>
 <HouseView house={publishHouse(draft)} lang={lang}/></aside></div></main>
}
