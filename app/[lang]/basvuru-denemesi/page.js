import {notFound} from "next/navigation";
import PublisherForm from "../../components/PublisherForm";
export const metadata={title:"Yayıncı başvurusu denemesi · Kevser",robots:{index:false,follow:false}};
export default async function Page({params}){
 if(process.env.VERCEL_ENV!=="preview"||(await params).lang!=="tr")notFound();
 return <main style={{background:"#faf7f0",minHeight:"100vh",padding:"5vh 4vw"}}>
 <article style={{maxWidth:620,margin:"auto",borderRadius:18,background:"white",padding:"4%",color:"#173e36",lineHeight:1.55}}>
 <small>KEVSER · YAYINCI STÜDYOSU</small><h1>Başvuru denemesi</h1>
 <strong>Örnek verilerle deneyin. Seçilen ses dosyası cihazınızda kalır.</strong>
 <PublisherForm demo/></article></main>
}
