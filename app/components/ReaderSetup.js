export default function ReaderSetup({setup}){
 if(!setup)return null;
 const {environment,rows}=setup;
 return <details style={{marginBlock:16,padding:16,background:"#fffaf0",color:"#123742",border:"1px solid #cfbf9e",borderRadius:12,overflowWrap:"anywhere"}}>
  <summary style={{cursor:"pointer",fontWeight:600}}>Okur Alanı · {environment} ayarları · {rows.filter(([,on])=>!on).length} kapalı veya eksik</summary>
  <p>Bu liste yalnızca sunucu ayarlarını gösterir. Veritabanı ve dosya erişimi ayrıca sınanmalıdır.</p>
  {rows.map(([label,on,hint])=><div key={label} style={{paddingBlock:10,borderTop:"1px solid #ddcfb9"}}>
   <strong>{label}</strong> · <span style={{color:on?"#14604b":"#91371d"}}>{on?"Tanımlı":"Kapalı veya eksik"}</span>
   {!on&&<div>{hint}</div>}
  </div>)}
  <small>Veritabanında room_page, room_at_post, post_room_once, reader_relationship ve reader_conversation işlevlerini, etkinlik görselleri için kevser-contributions deposunu kontrol edin.</small>
  {environment==="Önizleme"&&<details style={{marginTop:12}}>
   <summary style={{cursor:"pointer"}}>Önizleme veritabanı nasıl kontrol edilir?</summary>
   <p>Yalnızca test projesinde <code>supabase/staging/checkReaderSetup.sql</code> sorgusunu çalıştırın. Bu sorgu mesajları okumadan beş işlevi ve özel mesaj tablosunu denetler.</p>
   <ul>
    <li>ok · İlgili denetim geçti.</li>
    <li>missing veya missing_columns · İşlev, tablo ya da sütun eksik.</li>
    <li>service_access_missing · Sunucunun erişim izni eksik.</li>
    <li>unexpected_access · Erişim ayarlarını inceleyin. Kontrol tamamlanana kadar özelliği kapalı tutun.</li>
   </ul>
  </details>}
 </details>;
}
