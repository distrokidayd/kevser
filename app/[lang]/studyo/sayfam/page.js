import {redirect} from "next/navigation";
import {memberStudio} from "../../../lib/publisherStateServer";
import {canSaveHouse} from "../../../lib/publisherState.mjs";
import {classicDb} from "../../../lib/classicServer";
import {housePatch,blank} from "../../../lib/house.mjs";
import {hasTestProfile} from "../../../lib/previewKey.mjs";
import Editor from "../../../publishers/HouseEditor";

export default async function Page({params}){
 const {lang}=await params;
 const user=await memberStudio();
 if(!user?.approved)redirect("/"+lang+"/profile?sekme=yayinci");
 const {userId,sessionId}=user;
 const {data,error}=await classicDb().from("publisher_pages").select("id,draft,revision,live").eq("owner_id",userId).maybeSingle();
 if(error)return <p>Yayınevi kayıtları açılamadı. Veritabanı kurulumunu kontrol edin.</p>;
 async function save(input,revision,action){
  "use server";
  const current=await memberStudio();
  if(!canSaveHouse(current,userId,sessionId))return {error:"Oturum veya yayıncı yetkisi değişti. Sayfayı yenileyin."};
  if(process.env.VERCEL_ENV==="preview"&&!(await hasTestProfile(process.env,userId)))return {error:"Önizlemede yalnızca test profili kullanılabilir."};
  if(!Number.isSafeInteger(revision)||revision<0||!["draft","publish","hide"].includes(action))return {error:"Geçersiz işlem."};
  if(action==="hide"&&!revision)return {error:"Yayındaki sayfa bulunamadı."};
  let patch;
  try{patch=housePatch(input,revision,action)}catch{return {error:"Yayınevi adını, kitap adlarını, yazarları, baskı ve dil alanlarını kontrol edin."}}
  const table=classicDb().from("publisher_pages");
  const write=revision?table.update(patch).eq("owner_id",userId).eq("revision",revision):table.insert({...patch,owner_id:userId});
  const result=await write.select("id,revision").maybeSingle();
  if(result.error||!result.data)return {error:"Kayıt yapılamadı. Sayfanız başka bir sekmede değişmiş olabilir. Yeniden açıp kontrol edin."};
  return result.data;
 }
 return <Editor key={sessionId} account={userId} session={sessionId} lang={lang} initial={data?.draft||blank} published={!!data?.live} id={data?.id} revision={data?.revision||0} save={save}/>;
}
