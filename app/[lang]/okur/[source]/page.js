import {sourceLink} from "../../../lib/readerLinks.mjs";
import {readerDestination,centralProfiles} from "../../../lib/readerSuhuf.mjs";
import {notFound,redirect} from "next/navigation";
import {classicDb} from "../../../lib/classicServer";
import {readerPage} from "../../../lib/readerPage.mjs";
import {workPaths} from "../../../lib/classicLabels";
import catalog from "../../../lib/klasikler.json";
import ReaderMedia from "../../../components/ReaderMedia";
import {previewSealsOnly} from "../../../lib/sealPreview.mjs";

export const dynamic="force-dynamic";
export const metadata={title:"Okur katkıları · Kevser",robots:{index:false,follow:false}};

export default async function ReaderPage({params,searchParams}){
 const {lang,source}=await params;
 if(process.env.VERCEL_ENV==="preview"&&process.env.KEVSER_SUHUF==="enabled"){
   if(!centralProfiles(process.env))notFound();
   const href=await readerDestination(classicDb(),source).catch(()=>null);
   if(!href)notFound();
   redirect(href);
 }
 const page=Number((await searchParams).sayfa??1);
 let profile;
 try{profile=await readerPage(classicDb(),source,page,process.env.KEVSER_WRITTEN_V2==="enabled")}
 catch{return <main style={{padding:32,background:"#fff9ef",color:"#10374a"}}>Okur katkıları yüklenemedi. <a href={"?sayfa="+page}>Tekrar dene</a></main>}
 if(!profile)notFound();
 const media=process.env.VERCEL_ENV==="preview"&&!previewSealsOnly(process.env);
 const link={color:"#0b6059",textDecoration:"underline"};
 return <main style={{minHeight:"90vh",background:"#081923",color:"#fff6df",padding:"36px 5%"}}>
   <div style={{maxWidth:820,margin:"auto"}}>
     <a href={"/"+encodeURIComponent(lang)+"/books"} style={{color:"#edc47b"}}>← Okur Alanı</a>
     <header style={{margin:"32px 0",borderBottom:"1px solid #96774a",paddingBottom:16}}>
       <small style={{letterSpacing:3,color:"#edc47b"}}>OKUR KATKILARI</small>
       <h1 style={{font:"2.3rem Georgia",overflowWrap:"anywhere",marginBlock:12}}>{profile.name}</h1>
       <span>Kitaplara yazdığı katkılar · En yeniden eskiye</span>
     </header>
     {profile.rows.map(row=>{
       const work=catalog.find(b=>workPaths[b.id]?.join("-")===row.slug);
       const href=work&&sourceLink(lang,work.id,row);
       return <article key={row.id} style={{background:"#fffaed",borderRadius:14,color:"#10374a",marginBlock:18,padding:"clamp(16px,4vw,30px)",overflowWrap:"anywhere"}}>
         <small>{row.created&&new Date(row.created).toLocaleDateString("tr-TR",{timeZone:"Europe/Istanbul"})}
           {row.edition&&" · "+row.edition+". baskı"}</small>
         <h2 style={{font:"1.6rem Georgia",marginBlock:12}}>{work?work.author+" — "+work.title:row.slug}</h2>
         {media&&["audio","video","image"].includes(row.type)&&<ReaderMedia entry={{id:row.id,type:row.type}} slug={row.slug}/>}
         <p dir="auto" style={{font:"1.15rem/1.7 Georgia",whiteSpace:"pre-wrap"}}>{row.content}</p>
         {href&&<a href={href} style={link}>Katkıyı kitapta aç →</a>}
       </article>
     })}
     <nav aria-label="Okur sayfaları" style={{display:"flex",justifyContent:"space-between",color:"#efc683"}}>
       {page>1&&<a style={{color:"inherit"}} href={"?sayfa="+(page-1)}>← Daha yeni</a>}
       <span>Sayfa {page}</span>
       {profile.more&&<a style={{color:"inherit"}} href={"?sayfa="+(page+1)}>Daha eski →</a>}
     </nav>
   </div>
 </main>
}
