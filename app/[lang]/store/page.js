import {headers} from "next/headers";
import ClassicShelf from "../../components/ClassicShelf";
import {classicEditions} from "../../lib/classicServer";
import {countryLanguage} from "../../lib/classicLabels";

export default async function StorePage({params}){
  const {lang}=await params;
  const country=(await headers()).get("x-vercel-ip-country");
  const editions=await classicEditions().catch(()=>null);
  return <main style={{minHeight:"85vh",background:"#f8f5ed",color:"#163b35",padding:"4vh 5vw"}}>
    <div style={{maxWidth:1400,margin:"auto"}}>
      <div style={{display:"flex",flexWrap:"wrap",gap:16,justifyContent:"space-between",alignItems:"center"}}>
        <h1 style={{font:"normal clamp(38px,5vw,64px) Georgia",margin:0}}>Mağaza</h1>
        <a style={{background:"#164d41",color:"white",padding:"12px 18px",borderRadius:10,textDecoration:"none"}} href={"/"+lang+"/profile?sekme=kitaplik"}>Kitaplığım ve bekleyenler →</a>
      </div>
      <p>Dil seçerek baskıları karşılaştırın. Ücretsiz baskılar doğrudan kitaplığınıza eklenir. Ücretli baskılar bekleyenler listesinde kalır. Ödeme henüz açılmadı.</p>
      {editions?<ClassicShelf initialFilter="all" editions={editions} lang={lang} localLanguage={countryLanguage(country)}/>:
       <p role="alert">Katalog yüklenemedi. <a href={"/"+lang+"/store"}>Tekrar deneyin</a></p>}
    </div>
  </main>
}
