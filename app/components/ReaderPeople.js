"use client";
import {useState} from "react";
import {useAuth,SignInButton} from "@clerk/nextjs";

export default function ReaderPeople({person,name,author,rows,trial}){
 const {userId}=useAuth();
 const [profile,show]=useState(false);
 const [state,set]=useState({});
 const [error,warn]=useState("");
 function action(key,label){
   const k=JSON.stringify(["kevser-social-preview",userId,key]);
   return <button onClick={()=>{
     try{const v=sessionStorage.getItem(k)!=="1";sessionStorage.setItem(k,v?"1":"0");set({...state,[k]:v})}
     catch{warn("Bu tarayıcıda seçim saklanamadı.")}
   }}>{state[k]?label==="Takip et"?"✓ Takip ediliyor":"İstek taslağını geri al":label}</button>
 }
 function controls(key,member){
   if(!trial||key===userId)return null;
   if(!userId)return <SignInButton mode="modal"><button>Giriş yap</button></SignInButton>;
   return <>{action("follow:"+key,"Takip et")} {member&&action("friend:"+key,"Arkadaş ekle")}</>
 }
 return <section>
   {trial&&<small>Takip ve arkadaşlık denemesi · Yalnızca bu sekmede görünür, istek veya bildirim gönderilmez.</small>}
   {person&&person!=="Siz"&&<p><strong>{name}</strong> · Katkı yazarı　{controls(person,true)} <button onClick={()=>show(!profile)}>{profile?"Kapat":"Sayfasına git"}</button></p>}
   {profile&&<div><b>{name} · Bu kitaptaki katkıları</b>{rows.filter(r=>r.user_id===person).map(r=><p key={r.id}>{r.content}</p>)}</div>}
   {author&&<p><strong>{author}</strong> · Kitabın yazarı　{controls("author:"+author,false)}</p>}
   {error}
 </section>
}