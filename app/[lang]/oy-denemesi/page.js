import {notFound} from "next/navigation";
import Demo from "./Demo";
export const metadata={title:"Oy denemesi · Kevser",robots:{index:false,follow:false}};
export default async function Page({params,searchParams}){
 if(process.env.VERCEL_ENV!=="preview"||(await params).lang!=="tr")notFound();
 const {ornek}=await searchParams;
 const selection=ornek===undefined?"1497-grc":typeof ornek==="string"?ornek:"";
 return <Demo key={selection} selection={selection}/>;
}
