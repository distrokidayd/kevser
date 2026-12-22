"use client";
import {useState} from "react";
import {VoteButtons} from "../../components/VoteDialog";
import {newDay,balance,cast} from "../../lib/voteDemo.mjs";
import {selectionDemo} from "../../lib/selectionDemo.mjs";
import rounds from "../../lib/roundExamples.json";
import {trialCopies,trialWeight} from "../../lib/sealPreview.mjs";

const examples=[
 ["devlet","1497","Devlet","Şerh","Mağara benzetmesinde dışarıya çıkan kişinin geri dönüşü, öğrenen insanın başkalarına karşı sorumluluğunu da düşündürüyor."],
 ["rubailer","246","Rubailer","Yorum","Aynı rubainin iki çevirisinde son dizeyi yan yana okumak, sözcük seçiminin şiirin sesini nasıl değiştirdiğini gösteriyor."]
];
const action={background:"#fffdf7",color:"#16473e",border:"1px solid #bdbaaa",borderRadius:9,padding:"10px 16px",cursor:"pointer"};
function Qualification(){
 const [main,changeMain]=useState(10),[net,changeNet]=useState(390);
 const [minimumMain,setMain]=useState(200),[minimumOverall,setOverall]=useState(300);
 const {sample,count,included,selected,remaining,eligible}=selectionDemo(main,net,{minimumMain,minimumOverall});
 return <section id="secim-kosullari" style={{scrollMarginTop:140,marginTop:32,padding:"18px 4%",background:"#103a40",color:"#fff9ec",borderRadius:16}}>
   <h2 style={{fontFamily:"Georgia,serif"}}>90 katkıdan hangileri seçime girer?</h2>
   <p>Bu örnekte 39 katkının asıl puanı 200, diğer 50 katkının puanı sıfır. Son katkının puanlarını değiştirin. Bu deneme günlük bakiyenizi etkilemez.</p>
   <details style={{marginBottom:16}}><summary style={{cursor:"pointer"}}>Puan eşiklerini örnek verilerle dene</summary>
    <p>Bu ayarlar yalnızca buradaki 90 örneği etkiler. Sayfayı yenilediğinizde başlangıç değerleri geri gelir.</p>
    <label>En az asıl puan · {minimumMain}<input style={{display:"block",width:"100%"}} type="range" min="0" max="500" value={minimumMain} onChange={e=>setMain(Number(e.target.value))}/></label>
    <label>En az genel puan · {minimumOverall}<input style={{display:"block",width:"100%"}} type="range" min="0" max="800" value={minimumOverall} onChange={e=>setOverall(Number(e.target.value))}/></label>
    <button type="button" style={action} onClick={()=>{setMain(200);setOverall(300)}}>200 ve 300 puana dön</button>
   </details>
   <p>Asıl puan en az {minimumMain} veya genel puan en az {minimumOverall} olursa katkı bir kez sayılır. Yanıtlar ayrı aday olmaz. Mühür yalnız ana katkıya verilen oyu dörtle çarpar.</p>
   <label>Asıl puan · {main}<input style={{display:"block",width:"100%"}} type="range" min="0" max="400" value={main} onChange={e=>changeMain(Number(e.target.value))}/></label>
   <label>Yanıtların toplam etkisi · {net}<input style={{display:"block",width:"100%"}} type="range" min="-100" max="400" value={net} onChange={e=>changeNet(Number(e.target.value))}/></label>
   <p>Hazır örnekler eşikleri 200 ve 300 puana döndürür.</p>
   <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:14}}>
    {[[10,289,"Eşiğin hemen altı"],[10,390,"Genel puanla aday"],[210,0,"Asıl puanla ilk 20"]].map(([m,n,label])=><button key={label} style={action} onClick={()=>{setMain(200);setOverall(300);changeMain(m);changeNet(n)}}>{label}</button>)}
   </div>
   <div aria-live="polite">
    <h3 style={{color:"#ffdb8c"}}>Asıl puan {sample.main} · Genel puan {sample.display}</h3>
    <progress style={{width:"100%",accentColor:"#f6c775"}} aria-label="Nitelikli katkı" value={Math.min(count,40)} max={40}/>
    <p>{count} / 40 nitelikli katkı · {!selected.length?"Seçim için "+remaining+" nitelikli katkı daha gerekiyor.":included?"Örnek katkı ilk 20’ye girdi.":!eligible?"Örnek katkı puan koşulunu karşılamadı.":"Örnek katkı eşiğe sayıldı. Asıl puanı düşük olduğu için ilk 20’ye giremedi."}</p>
   </div>
   <p>Sıralamada yalnız asıl puan kullanılır. Eşitlikte yeni katkı öne geçer. Bu örnekte son katkı en yenisidir. Yanıtların net etkisi pozitif değilse genel puan alanında iki çizgi görünür.</p>
 </section>
}

export default function Demo({selection}){
 const copies=trialCopies(selection);
 const [state,set]=useState(()=>newDay());
 const [selected,select]=useState(0);
 const round=rounds[selected];
 return <main style={{minHeight:"100vh",background:"#f8f5ed",padding:"5vh 5vw",color:"#153f37",lineHeight:1.55}}>
 <div style={{maxWidth:930,margin:"auto"}}>
 <small style={{letterSpacing:2}}>KEVSER · SEÇİM USULÜMÜZ</small>
 <h1 style={{fontFamily:"Georgia,serif",fontSize:"clamp(30px,5vw,50px)",marginBlock:12}}>Bir oy kaç puan eder?</h1>
 <p>İki kitap aynı günlük bakiyeyi kullanır. Deneme oyları kaydedilmez. Sayfayı yenilediğinizde başa dönersiniz.</p>
 <div role="status" style={{display:"flex",gap:16,flexWrap:"wrap",justifyContent:"space-between",background:"#143f37",color:"white",padding:20,borderRadius:14}}>
 <strong>{state.day}. gün · Kalan hak</strong><span>Olumlu <b>{state.positive} / 100</b></span><span>Olumsuz <b>{state.negative} / 100</b></span></div>
 <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,350px),1fr))",gap:16,marginBlock:20}}>
 {examples.map(([id,work,title,type,text])=>{
 const {count,factor}=trialWeight(copies,work);
 const vote=state.votes[id];
 function simulate({value}){
   if(value===undefined)return balance(state,id,factor);
   set(cast(state,id,factor,value));
 }
 return <article key={id} style={{background:"white",border:"1px solid #ddd5c6",borderRadius:16,padding:22}}>
 <small style={{color:"#794624"}}>{count?count+" mühürlü nüsha · ×4":"Mühürsüz · ×1"} · Örnek {type.toLowerCase()}</small>
 {count>1 && <p>Aynı eserin birden fazla mührü oy gücünü artırmaz.</p>}
 <h2 style={{fontFamily:"Georgia,serif",marginBlock:8}}>{title}</h2>
 <p>{text}</p>
 <p aria-live="polite">{vote?<><b>Oyunuz {vote.value>0?"+":""}{vote.value} × {factor} = {vote.score>0?"+":""}{vote.score}</b><br/>Bugün bu oy için kullanılan puan · {balance(state,id,factor).paid}</>:"Henüz oy vermediniz."}</p>
 <div style={{display:"flex",gap:8,flexWrap:"wrap"}}><VoteButtons simulate={simulate} onSaved={()=>{}}/></div>
 </article>})}</div>
 <div style={{display:"flex",gap:12,flexWrap:"wrap"}}><button style={action} onClick={()=>set(newDay(state))}>Ertesi güne geç →</button>
 <button style={action} onClick={()=>set(newDay())}>Oyları sıfırla</button>
 <a style={action} href="/tr/profile?sekme=kitaplik#muhur-ekle">Örnek mühürleri seç</a></div>
 <p>Örneğin bugün 50 olumlu puan verin. Ertesi gün aynı oyu önce 60’a çıkarın, sonra 40’a indirin. Yalnızca o gün harcadığınız 10 puan geri gelir.</p>
 <Qualification/>
 <section id="baskilar" style={{marginTop:32,padding:"18px 4%",background:"white",borderRadius:16,border:"1px solid #ddd5c6"}}>
 <h2 style={{fontFamily:"Georgia,serif"}}>Sonraki baskıya kaç katkı girer?</h2>
 <p>Bu ayrı örnekte her baskı için gereken sayıya ulaşıldığında seçim yapılıyor. Yukarıdaki deneme oyları bu sayıları değiştirmez.</p>
 <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{rounds.map((item,i)=>
 <button key={item.edition} aria-pressed={selected===i} onClick={()=>select(i)}
 style={selected===i?{...action,color:"white",background:"#143f37"}:action}>{item.edition}. baskı</button>)}</div>
 <div aria-live="polite">
 <h3>{round.threshold} nitelikli katkıdan asıl puanı en yüksek {round.places} çalışma değerlendirmeye alınır.</h3>
 {round.threshold%2===1&&<p>Yarısı 37,5 olduğu için sayı 38’e yuvarlanır.</p>}
 <div aria-hidden="true" style={{display:"flex",flexWrap:"wrap",gap:5,maxWidth:495}}>
 {Array.from({length:round.threshold},(_,i)=><span key={i} style={{width:15,height:15,borderRadius:3,background:i<round.places?"#16654f":i>=round.threshold-round.removed?"#963644":"#ecce83"}}/>)}</div>
 <p>Seçilen {round.places} · Bekleyen {round.threshold-round.places-round.removed} · Silinen {round.removed}</p>
 {round.removed>0&&<p>Seçilen 20 katkının ortalaması +800 puan. Bekleyen bir katkının asıl puanı +300 ve −1.100 oyla −800 olur. Yanıtlarının toplamı +1.100 olduğu için genel puanı 300’dür ve nitelikli sayılmıştır. Silme sınırına ulaştığı için bu katkı silinir. Önceden belirlenen 60 katkılık eşik korunur.</p>}
 <p><strong>{round.edition+1}. baskı için eşik {round.nextThreshold} nitelikli katkı.</strong> Bekleyen {round.threshold-round.places-round.removed} katkıya {round.remaining} yeni nitelikli katkı eklenmesi gerekir.</p>
 </div></section>
 </div></main>
}
