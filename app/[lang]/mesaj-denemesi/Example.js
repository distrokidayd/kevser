"use client";
import {useState} from "react";
import s from "./example.module.css";

const readers=["Lale","Deniz","Ekin"];
const friends=[[1,2],[0],[0]];
function Thread({sender,recipient,items,append}){
 const [text,edit]=useState("");
 const other=readers[recipient];
 if(!friends[sender]?.includes(recipient)||!friends[recipient]?.includes(sender))return null;
 const messages=items.filter(m=>(m.from===sender&&m.to===recipient)||(m.from===recipient&&m.to===sender));
 return <section className={s.thread}>
   <h2>{other} ile yazışma</h2>
   <div role="log" aria-label="Mesajlar">
    {!messages.length&&<p>Henüz mesaj yok.</p>}
    {messages.map(m=><article key={m.id} data-mine={m.from===sender}>
     <b>{m.from===sender?"Sen":other}</b><div>{m.body}</div>
    </article>)}
   </div>
   <form onSubmit={e=>{
     e.preventDefault();
     if(!text.trim())return;
     append(list=>[...list,{from:sender,to:recipient,body:text.trim(),id:list.length}]);
     edit("");
   }}>
    <label>Alıcı · {other}<textarea value={text} rows={3} onChange={e=>edit(e.target.value)} placeholder="Örnek mesaj yaz…"/></label>
    <button disabled={!text.trim()}>Örneğe ekle</button>
   </form>
 </section>;
}
export default function Example(){
 const [[sender,recipient],choose]=useState([0,1]);
 const [items,append]=useState([]);
 return <div className={s.wrap}>
  <h1>Özel mesajlar</h1>
  <p>Deneme · Tüm kişiler kurmacadır. Mesajlar kimseye iletilmez ve sayfa yenilendiğinde silinir. Kişi değişince gönderilmemiş metin temizlenir.</p>
  <label>Örnek okur <select value={sender} onChange={e=>{
   const next=Number(e.target.value);
   choose([next,friends[next][0]]);
  }}>{readers.map((name,i)=><option key={i} value={i}>{name}</option>)}</select></label>
  <nav aria-label="Arkadaşlar">{friends[sender].map(id=><button key={id} aria-pressed={recipient===id} onClick={()=>choose([sender,id])}>{readers[id]}</button>)}</nav>
  <Thread key={sender+"-"+recipient} {...{sender,recipient,items,append}}/>
 </div>;
}
