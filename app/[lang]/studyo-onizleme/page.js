import {sampleReplyView} from "../../lib/studioSampleReplies.mjs";
import {notFound} from "next/navigation";
import Studio from "../../publishers/Studio";
export default async function Page({params,searchParams}){
  if(process.env.VERCEL_ENV!=="preview"&&process.env.NODE_ENV!=="development")notFound();
  const {lang}=await params;
  const mode=(await searchParams)?.yanit;
  if(mode!==undefined&&mode!=="dizi"&&mode!=="devam")notFound();
  return <Studio lang={lang} account="tasarim-onizlemesi" demo reviewSample={!!mode} sampleReplies={sampleReplyView(mode)}/>;
}
