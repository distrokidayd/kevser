import {houses} from "../../lib/houseServer";
import {themes} from "../../lib/house.mjs";
import s from "../../publishers/house.module.css";
export const dynamic="force-dynamic";
export default async function Publishers({params}){
 const {lang}=await params; const list=await houses().catch(()=>null);
 return <main className={s.page}>
   <h1 style={{font:"normal clamp(38px,5vw,64px) Georgia"}}>Yayınevleri</h1>
   <div className={s.shelf}>
    <a className={s.book} style={{"--tone":themes.ink}} href={"/"+lang+"/books?yayinevi=kevser"}><small>KEVSER</small><h3>Kevser Yayın Evi</h3>Okur Alanı →</a>
    {list?.map(h=><a className={s.book} key={h.id} style={{"--tone":themes[h.theme]}} href={"/"+lang+"/publishers/"+h.id}><small>{h.books.length} kitap</small><h3>{h.name}</h3>Yayınevine git →</a>)}
   </div>{!list&&<p>Diğer yayınevleri şu anda yüklenemedi.</p>}
   <p>Yayıncı başvurunuzu takip etmek veya onaylı hesabınızla stüdyoya girmek için profilinizi açın.</p>
   <a href={"/"+lang+"/profile?sekme=yayinci"}>Yayıncı / Stüdyo →</a>
   {lang==="tr"&&process.env.VERCEL_ENV==="preview"&&<p><a href="/tr/basvuru-denemesi">Örnek başvuruyu dene →</a></p>}
   {lang==="tr"&&process.env.VERCEL_ENV==="preview"&&<p><a href="/tr/sozlesme-denemesi">Sözleşme taslağını başvuru formunda dene →</a></p>}
 </main>
}
