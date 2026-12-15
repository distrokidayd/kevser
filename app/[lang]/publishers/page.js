export default async function Publishers({params}){
 const {lang}=await params;
 return <main style={{padding:"6vh 6vw",background:"#f8f5ed",color:"#173d36",minHeight:"75vh"}}>
   <h1 style={{font:"normal clamp(38px,5vw,64px) Georgia"}}>Yayınevleri</h1>
   <p>Yayınevi dizini hazırlanıyor.</p>
   <p>Yayıncı başvurunuzu takip etmek veya onaylı hesabınızla stüdyoya girmek için profilinizi açın.</p>
   <a href={"/"+lang+"/profile?sekme=yayinci"}>Yayıncı / Stüdyo →</a>
   {lang==="tr"&&process.env.VERCEL_ENV==="preview"&&<p><a href="/tr/basvuru-denemesi">Örnek başvuruyu dene →</a></p>}
   {lang==="tr"&&process.env.VERCEL_ENV==="preview"&&<p><a href="/tr/sozlesme-denemesi">Sözleşme taslağını başvuru formunda dene →</a></p>}
 </main>
}
