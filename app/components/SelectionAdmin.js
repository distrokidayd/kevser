"use client";
import {useState,useEffect} from "react";

export default function SelectionAdmin(){
  const [slug,setSlug]=useState("");
  const [data,setData]=useState(null);
  const [floor,setFloor]=useState("");
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    setData(null);
    async function load(){
      const result=await fetch("/api/admin/selection?book="+encodeURIComponent(slug),{signal:controller.signal});
      if(result.status===403)return;
      if(!result.ok)throw Error();
      const snapshot=await result.json();
      if(!controller.signal.aborted){
        setData(snapshot);
        setFloor(String(snapshot.policy.removal_floor));
      }
    }
    load().catch(()=>{if(!controller.signal.aborted)setData(false)});
    return ()=>controller.abort();
  },[slug,revision]);
  async function save(event){
    event.preventDefault();
    setBusy(true);
    try{
      const result=await fetch("/api/admin/selection",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({floor:Number(floor),version:data.policy.changed_at})});
      if(result.status===409)setNotice("Ayar başka bir oturumda değişti. Güncel değeri kontrol edin.");
      else if(!result.ok)throw Error();
      else setNotice("Tüm kitaplar için alt barem kaydedildi.");
      setRevision(n=>n+1);
    }catch{setNotice("Kaydetme doğrulanamadı. Tekrar deneyin.")}
    finally{setBusy(false)}
  }
  if(data===false)return <button onClick={()=>setRevision(n=>n+1)}>Baskı ayarlarını yeniden yükle</button>;
  if(!data)return null;
  const r=data.round;
  return <details style={{background:"#fffefa",color:"#153931",padding:18,marginBlock:16,borderRadius:12}}>
    <summary style={{cursor:"pointer"}}>Baskı seçimi ve silme baremi</summary>
    <form onSubmit={save}>
      <label>Tüm kitaplar için alt barem <input type="number" min="-2147483648" max="-1" required value={floor} onChange={e=>setFloor(e.target.value)}/></label>
      <button disabled={busy||Number(floor)===data.policy.removal_floor}>Baremi kaydet</button>
    </form>
    <p role="status">{notice}</p>
    {r && <>
      <label>Eser <select disabled={busy} value={data.selected} onChange={e=>{setNotice("");setSlug(e.target.value)}}>
        {data.books.map(book=><option key={book.slug} value={book.slug}>{book.author} — {book.title}</option>)}
      </select></label>
      <h3>{r.edition}. baskı önizlemesi · {r.waiting} / {r.threshold} katkı</h3>
      {r.remaining>0?<p>İlk {r.places} çalışmanın seçimi için {r.remaining} katkı daha gerekiyor.</p>:<>
        <p>Yayımlanmış katkılar ve adayların puan ortalaması {r.mean.toLocaleString("tr-TR")}. Sonraki eşik {r.nextThreshold}.</p>
        <p>{r.cutoff===null?"Bu turda otomatik silme uygulanmaz.":"Silme sınırı "+r.cutoff+" puan. Sınırda veya altında kalan "+r.flagged+" bekleyen katkı var."}</p>
        <ol>{r.selected.map(row=><li key={row.id}><strong>{row.score} puan</strong> · {row.excerpt}</li>)}</ol>
      </>}
      <small>Önizleme kayıtlı baremi kullanır. Burada yapılan hesaplama katkıları yayımlamaz veya silmez.</small>
    </>}
  </details>
}
