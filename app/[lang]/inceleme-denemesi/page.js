import {notFound} from "next/navigation";
import Demo from "./Demo";
export const metadata={title:"Şikâyet ve itiraz denemesi · Kevser",robots:{index:false,follow:false}};
export default async function Page({params,searchParams}){
  if(process.env.VERCEL_ENV!=="preview" || (await params).lang!=="tr")notFound();
  const reply=(await searchParams).tur==="yanit";
  return <Demo key={String(reply)} reply={reply}/>;
}
