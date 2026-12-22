"use client";
import {useEffect,useState} from "react";
import {useAuth} from "@clerk/nextjs";
import samples from "../lib/popularSamples.json";
import pages from "../lib/popularPages.json";
import {bookmark} from "../lib/sampleBookmark.mjs";
import {languageNames} from "../lib/classicLabels";
import {popularOffer,popularTotal,readPopular,changePopular} from "../lib/popularLibrary.mjs";

export function usePopularLibrary(enabled){
 const {isLoaded,userId}=useAuth();
 const [snapshot,setSnapshot]=useState(null);
 const ready=enabled&&isLoaded;
 const current=ready&&snapshot?.member===userId?snapshot:null;
 useEffect(()=>{
   if(!ready)return;
   function sync(){
     try{setSnapshot({member:userId,books:withBookmarks(userId)})}
     catch{setSnapshot({member:userId,error:true})}
   }
   sync();
   if(location.hash==="#populer-raf")document.getElementById("populer-raf")?.scrollIntoView();
   window.addEventListener("pageshow",sync);
   return ()=>window.removeEventListener("pageshow",sync);
 },[ready,userId]);
 function update(title,add){
   if(!current)return;
   try{changePopular(sessionStorage,samples,title,add,userId);setSnapshot({member:userId,books:withBookmarks(userId)})}
   catch{setSnapshot({member:userId,error:true})}
 }
 return {books:current?.books||[],loading:!current,member:userId,error:current?.error,remove:title=>update(title,false),add:title=>update(title,true)};
}

function withBookmarks(member){
 return readPopular(sessionStorage,samples,member).map(book=>{
   const work=book.textKey;
   return {...book,hasSample:!!pages[work]?.length,last:bookmark(sessionStorage,work,pages[work]?.length||0,member)};
 });
}

export default function PopularLibrary({shelf,visible=shelf.books,inCatalog=false}){
 const total=popularTotal(shelf.books);
 return <section id="populer-raf" style={{scrollMarginTop:130,background:"#fcfaf3",border:"1px solid #ded6bf",padding:22,borderRadius:16,color:"#183c35",marginBlock:20}}>
  <small>ÖNİZLEME · POPÜLER KİTAPLAR</small>
  <h2 style={{fontFamily:"Georgia,serif",marginBlock:10}}>Örnek kitaplığım</h2>
  <p>Bu sekmede misafir ve üye rafları ayrı tutulur. Hesabınıza kitap eklenmez ve ödeme alınmaz.</p>
  {shelf.loading?<p role="status">Örnek raf yükleniyor…</p>:shelf.error?<p role="alert">Bu sekmedeki seçimler okunamadı veya kaydedilemedi.</p>:
   <div aria-live="polite">
   {!visible.length?<p>{shelf.books.length?"Aramanıza uygun örnek eser bulunamadı.":"Henüz örnek kitap seçmediniz."}</p>:
   ["free","pending","unknown"].map(group=>{
     const rows=visible.filter(b=>popularOffer(b.price).group===group);
     if(!rows.length)return null;
     return <div key={group}><h3>{group==="unknown"?"Fiyatı doğrulanamayanlar":group==="pending"?"Satın alınmayı bekleyenler":"Ücretsiz kitaplar"} ({rows.length})</h3>
     {rows.map(book=><div key={book.href} style={{display:"flex",alignItems:"center",flexWrap:"wrap",gap:12,borderTop:"1px solid #ded6bf",paddingBlock:14}}>
       <div style={{borderLeft:"6px solid "+book.color,paddingLeft:12,flex:"1 1 180px"}}>
        <a href={book.href} style={{fontSize:18,color:"#14594a"}}>{book.title}</a><br/>
        <small>{book.author} · {book.type} · {languageNames[book.language]||book.language}</small>
        <br/>{book.hasSample&&<a href={book.href+"#ornek-metin"} style={{color:"#14594a"}}>{book.last?"Örneğe devam et · "+book.last+". sayfa":"Örnek sayfaları oku"} →</a>}
       </div>
       {group!=="free"&&<strong>{popularOffer(book.price).label}</strong>}
       <button aria-label={book.title+" adlı örneği çıkar"} onClick={()=>shelf.remove(book.href)} style={{background:"white",color:"#892d3e",border:"1px solid #cbbfab",padding:9,borderRadius:8,cursor:"pointer"}}>Çıkar</button>
     </div>)}</div>;
   })}
   {total>0&&<p><strong>Tüm bekleyenlerin örnek toplamı · {total.toLocaleString("tr-TR")} ₺</strong></p>}
   </div>}
  {!inCatalog&&<a style={{color:"#14594a"}} href="/tr/books/tur/populer-kitaplar">Popüler Kitaplar’a git →</a>}
 </section>;
}
