"use client";
import {useReducer,useState} from "react";
import {act,initial,view} from "./scenario.mjs";
import s from "./demo.module.css";

export default function Demo({reply}){
  const [state,dispatch]=useReducer(act,{...initial,reply});
  const name=reply?"Yanıt":"Katkı";
  const [reason,setReason]=useState("");
  const r=view(state);
  const send=type=>dispatch({type,reason});
  return <main className={s.page}><div className={s.wrap}>
    <small>KEVSER  /  DENEME ALANI</small>
    <h1>Şikâyetten karara</h1>
    <a href={reply?"?tur=katki":"?tur=yanit"}>{reply?"Ana katkı":"Yanıt"} şikâyetini dene →</a>
    <p>Kurgusal bir kayıt üzerinde sırayla farklı kişilerin kararlarını deneyin. İşlemler yalnızca bu sekmede kalır. Sayfa yenilendiğinde silinir.</p>
    <div className={s.grid}>
      <section>
        <small>PLATON  /  DEVLET  /  VII. KİTAP</small>
        {reply&&<><h2>Ana katkı · Okurlara açık</h2><p>Mağara benzetmesindeki dönüşü nasıl yorumluyorsunuz?</p></>}
        <h2>{reply?"Şikâyet edilen yanıt":"Okur katkısı"}</h2>
        <blockquote>“Mağaradan çıkmak, insanın kendi düşüncelerini sınaması demektir.”</blockquote>
        <strong>Şikâyet gerekçesi</strong>
        <p>Bu cümle doğrudan alıntı gibi yazılmış. Metinde kaynağını bulamadım.</p>
        <div aria-live="polite" className={s.state}>
          <strong>{r.expired?"İtiraz süresi doldu":r.status}</strong><br/>
          {name} {r.visible?"okurlara açık.":"okurlara kapalı."} · {r.yes} onay · {r.no} ret
        </div>
        {r.yes===2&&<aside aria-live="polite">
          <h3>{name} sahibinin sistem mesajları</h3>
          <strong>{reply?"Yanıtınız":"Katkınız"} askıya alındı · Devlet</strong>
          <p>İki yayıncı şikâyeti onayladı. {reply?"Tartışma alanından":"Kitabın Katkılar bölümünden"} 24 saat içinde itiraz edebilirsiniz. Son başvuru {new Date(new Date(state.row.publisher_votes.at(-1).votedAt).getTime()+86400000).toLocaleString("tr-TR",{timeZone:"Europe/Istanbul"})} (Türkiye saati).</p>
          {state.row.admin_decision&&<><strong>İtiraz kararı · Devlet</strong>
            <p>{r.visible?"İtirazınız kabul edildi. İçerik yeniden okurlara açık.":"İtirazınız reddedildi. İçerik askıda kaldı."}</p></>}
        </aside>}
      </section>
      <section>
        <small>SIRADAKİ ADIM</small>
        {r.step==="vote"&&<>
          <h2>{r.reviewer}</h2>
          <p>İki farklı yayıncı onaylarsa {reply?"yalnızca bu yanıt":"katkı"} askıya alınır. İki ret şikâyeti kapatır. Oylar ayrılırsa üçüncü yayıncı değerlendirir.</p>
          <button onClick={()=>send("approve")}>Şikâyeti onayla</button>
          <button onClick={()=>send("reject")}>Şikâyeti reddet</button>
        </>}
        {r.step==="appeal"&&<>
          <h2>{name} sahibi</h2>
          <p>İkinci onaydan itibaren 24 saatiniz var. Son tarih {new Date(r.deadline).toLocaleString("tr-TR",{timeZone:"Europe/Istanbul"})} (Türkiye saati).</p>
          <label>İtiraz gerekçeniz<textarea value={reason} rows={4} onChange={e=>setReason(e.target.value)} placeholder="Örneğin, bu cümle benim yorumumdur."/></label>
          <button disabled={!reason.trim()} onClick={()=>send("appeal")}>İtiraz et</button>
          <button onClick={()=>send("expire")}>24 saat geçir</button>
        </>}
        {r.step==="resolve"&&<>
          <h2>Yönetici</h2>
          <strong>Okurun itirazı</strong><p dir="auto">{r.appeal.reason}</p>
          <button onClick={()=>send("accept")}>Kabul et ve {reply?"yanıtı":"katkıyı"} aç</button>
          <button onClick={()=>send("deny")}>Reddet ve askıda bırak</button>
        </>}
        {r.step==="finished"&&<><h2>Deneme tamamlandı</h2><p>{state.log.at(-1)}</p></>}
        {state.log.length>0&&<ol>{state.log.map((item,i)=><li key={i}>{item}</li>)}</ol>}
      </section>
    </div>
    <button onClick={()=>{setReason("");send("reset")}}>Baştan dene</button>
  </div></main>;
}
