import {notFound} from "next/navigation";
import Example from "./Example";
export const metadata={title:"Mesaj denemesi · Kevser",robots:{index:false,follow:false}};
export default async function Page({params}){
 if(process.env.VERCEL_ENV!=="preview"||(await params).lang!=="tr")notFound();
 return <Example/>;
}
