"use client";
import {useState} from "react";
import PublisherDecision from "../../components/PublisherDecision";
export default function Demo(){
 const [result,set]=useState(null);
 return <main style={{background:"#faf7f0",minHeight:"100vh",padding:"7vh 5vw",color:"#193d36"}}>
 <article style={{maxWidth:640,margin:"auto",background:"white",border:"1px solid #ddd2bb",borderRadius:16,padding:"5%",lineHeight:1.55}}>
 <small>KEVSER  ·  YAYINCI BAŞVURULARI</small>
 <h1 style={{fontFamily:"Georgia,serif"}}>Yayıncı kararı denemesi</h1>
 <p>Bu örnek yalnızca bu sayfada çalışır. Gerçek bir hesap veya bildirim etkilenmez.</p>
 {!result?<><hr/><h2>Deniz Örnek</h2><p>Klasik eserlerin farklı çevirilerini karşılaştıran bir baskı hazırlamak istiyorum.</p>
 <PublisherDecision name="Deniz Örnek" onDecision={(action,note)=>set({ok:action==="approve",note})}/></>:
 <section role="status"><h2>Üyenin sistem mesajı</h2><p>{result.ok?"Yayıncı başvurunuz onaylandı. Profilinizden stüdyoya girebilirsiniz.":"Yayıncı başvurunuz reddedildi."} {result.note}</p>
 {result.ok&&<p><a href="/tr/studyo-onizleme">Örnek stüdyoya git →</a></p>}<button onClick={()=>set(null)}>Yeniden dene</button></section>}
 </article></main>
}
