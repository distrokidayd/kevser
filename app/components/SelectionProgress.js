"use client";
import {refreshSelection,readSelectionProgress} from "../lib/editionShelf.mjs";
import {useEffect,useState} from "react";

export default function SelectionProgress({bookSlug,revision,onRound}) {
  const [round,setRound] = useState(null);
  const [retry,setRetry] = useState(0);
  useEffect(() => {
    const controller=new AbortController();
    onRound?.(previous=>refreshSelection(previous,bookSlug,null));
    readSelectionProgress(bookSlug,controller.signal,data=>{
      setRound(data);
      onRound?.(previous=>refreshSelection(previous,bookSlug,data));
    });
    return ()=>controller.abort();
  }, [bookSlug,revision,retry,onRound]);
  if (round === false) return <button onClick={()=>setRetry(n=>n+1)}>Baskı bilgisini yeniden yükle</button>;
  if (!round||onRound) return null;
  return <section aria-label="Sonraki baskı" style={{padding:"18px 22px",background:"#f7f4ea",color:"#183d36",borderRadius:14,marginBottom:18}}>
    <strong>{round.edition}. baskı · {round.waiting} / {round.threshold} {round.minimumMain!=null?"nitelikli katkı":"katkı"}</strong>
    <progress aria-label="Baskı için toplanan katkılar" value={round.waiting} max={round.threshold}
      style={{display:"block",width:"100%",accentColor:"#20694e",margin:"10px 0"}}/>
    <span>{round.remaining ? "Seçim için "+round.remaining+" katkı daha gerekiyor." : "Seçim eşiğine ulaşıldı."} Asıl puan sırasındaki ilk {round.places} katkı bu baskı için değerlendirilecek.</span>
  </section>;
}
