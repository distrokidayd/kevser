"use client";
import {useState} from "react";
import {VoteButtons} from "../../components/VoteDialog";
import {newDay,balance,cast} from "../../lib/voteDemo.mjs";

const examples=[
 ["devlet",4,"Devlet","Şerh","Mağara benzetmesinde dışarıya çıkan kişinin geri dönüşü, öğrenen insanın başkalarına karşı sorumluluğunu da düşündürüyor."],
 ["rubailer",1,"Rubailer","Yorum","Aynı rubainin iki çevirisinde son dizeyi yan yana okumak, sözcük seçiminin şiirin sesini nasıl değiştirdiğini gösteriyor."]
];
const action={background:"#fffdf7",color:"#16473e",border:"1px solid #bdbaaa",borderRadius:9,padding:"10px 16px",cursor:"pointer"};
export default function Demo(){
 const [state,set]=useState(()=>newDay());
 return <main style={{minHeight:"100vh",background:"#f8f5ed",padding:"5vh 5vw",color:"#153f37",lineHeight:1.55}}>
 <div style={{maxWidth:930,margin:"auto"}}>
 <small style={{letterSpacing:2}}>KEVSER · SEÇİM USULÜMÜZ</small>
 <h1 style={{fontFamily:"Georgia,serif",fontSize:"clamp(30px,5vw,50px)",marginBlock:12}}>Bir oy kaç puan eder?</h1>
 <p>İki kitap aynı günlük bakiyeyi kullanır. Deneme oyları kaydedilmez. Sayfayı yenilediğinizde başa dönersiniz.</p>
 <div role="status" style={{display:"flex",gap:16,flexWrap:"wrap",justifyContent:"space-between",background:"#143f37",color:"white",padding:20,borderRadius:14}}>
 <strong>{state.day}. gün · Kalan hak</strong><span>Olumlu <b>{state.positive} / 100</b></span><span>Olumsuz <b>{state.negative} / 100</b></span></div>
 <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,350px),1fr))",gap:16,marginBlock:20}}>
 {examples.map(([id,factor,title,type,text])=>{
 const vote=state.votes[id];
 function simulate({value}){
   if(value===undefined)return balance(state,id,factor);
   set(cast(state,id,factor,value));
 }
 return <article key={id} style={{background:"white",border:"1px solid #ddd5c6",borderRadius:16,padding:22}}>
 <small style={{color:"#794624"}}>{factor===4?"Mühürlü · ×4":"Mühürsüz · ×1"} · Örnek {type.toLowerCase()}</small>
 <h2 style={{fontFamily:"Georgia,serif",marginBlock:8}}>{title}</h2>
 <p>{text}</p>
 <p aria-live="polite">{vote?<><b>Oyunuz {vote.value>0?"+":""}{vote.value} × {factor} = {vote.score>0?"+":""}{vote.score}</b><br/>Bugün bu oy için kullanılan puan · {balance(state,id,factor).paid}</>:"Henüz oy vermediniz."}</p>
 <div style={{display:"flex",gap:8,flexWrap:"wrap"}}><VoteButtons simulate={simulate} onSaved={()=>{}}/></div>
 </article>})}</div>
 <div style={{display:"flex",gap:12,flexWrap:"wrap"}}><button style={action} onClick={()=>set(newDay(state))}>Ertesi güne geç →</button>
 <button style={action} onClick={()=>set(newDay())}>Baştan dene</button></div>
 <p>Örneğin bugün 50 olumlu puan verin. Ertesi gün aynı oyu önce 60’a çıkarın, sonra 40’a indirin. Yalnızca o gün harcadığınız 10 puan geri gelir.</p>
 </div></main>
}
