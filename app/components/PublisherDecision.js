"use client";
import {useState} from "react";
const button={padding:"10px 16px",border:0,borderRadius:8,color:"white",cursor:"pointer",fontWeight:600};
export default function PublisherDecision({name,onDecision}){
  const [choice,choose]=useState(""),[note,write]=useState(""),[busy,wait]=useState(false),[error,fail]=useState("");
  async function submit(){
    if(busy)return;
    wait(true);fail("");
    try{await onDecision(choice,note.trim())}catch(e){fail(e.message||"İşlem tamamlanamadı.")}
    finally{wait(false)}
  }
  return <div style={{display:"flex",gap:10,flexWrap:"wrap",marginTop:16}}>
    {!choice?<><button style={{...button,background:"#12604f"}} onClick={()=>choose("approve")}>Yayıncı olarak onayla</button>
      <button style={{...button,background:"#923d33"}} onClick={()=>choose("reject")}>Başvuruyu reddet</button></>:
      <><strong style={{width:"100%"}}>{name} için {choice==="approve"?"stüdyo erişimi açılacak":"başvuru reddedilecek"}. Üyeye bildirim gönderilecek.</strong>
      <label style={{width:"100%"}}>Üyeye not (isteğe bağlı)
      <textarea rows={3} maxLength={500} style={{display:"block",width:"100%",boxSizing:"border-box",marginTop:6}} disabled={busy} value={note} onChange={e=>write(e.target.value)}/></label>
      <button disabled={busy} style={{...button,background:"#164e48"}} onClick={submit}>{busy?"Kaydediliyor…":"Kararı kesinleştir"}</button>
      <button disabled={busy} onClick={()=>{choose("");fail("");write("")}}>Vazgeç</button>
      {error&&<p role="alert">{error}</p>}</>}
  </div>
}
