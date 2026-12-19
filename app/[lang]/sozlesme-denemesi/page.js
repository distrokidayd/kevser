import {notFound} from "next/navigation";
import AgreementEditor from "../../components/AgreementEditor";
export const metadata={title:"Yayıncı sözleşmesi taslağı · Kevser",robots:{index:false,follow:false}};
export default async function Page({params}){
 if(process.env.VERCEL_ENV!=="preview"||(await params).lang!=="tr")notFound();
 return <main style={{background:"#faf7f0",minHeight:"100vh",padding:"5vh 4vw"}}>
  <article style={{maxWidth:740,margin:"auto",borderRadius:18,background:"white",padding:"4%",color:"#173e36"}}>
   <small>KEVSER · YÖNETİCİ ÖNİZLEMESİ</small>
   <h1 style={{font:"normal clamp(28px,5vw,42px) Georgia"}}>Yayıncı sözleşmesi taslağı</h1>
   <AgreementEditor demo/>
  </article>
 </main>
}
