import {auth} from "@clerk/nextjs/server";
import {SignInButton} from "@clerk/nextjs";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";
export default async function AdminLayout({children}){
 const {userId,sessionId}=await auth();
 const admin=process.env.ADMIN_USER_ID;
 if(!userId||!sessionId||!admin||userId!==admin){
   return <main style={{padding:"8vh 7%",background:"#f8f4ea",color:"#10333e",minHeight:"70vh"}}>
     <h1>Kevser Yönetim Konsolu</h1>
     {!userId||!sessionId ? <>
       <p>Devam etmek için yönetici hesabınızla giriş yapın.</p>
       <SignInButton mode="modal" forceRedirectUrl="/tr/admin"><button style={{background:"#11554c",color:"white",padding:"12px 22px",borderRadius:8,border:0,cursor:"pointer"}}>Giriş yap</button></SignInButton>
     </> : <p role="alert">{admin?"Bu hesabın yönetici yetkisi yok. Profil menüsünden yönetici hesabınıza geçin.":"Bu ortamda yönetici hesabı henüz tanımlanmamış."}</p>}
   </main>;
 }
 return children;
}
