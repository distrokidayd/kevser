import {notFound} from "next/navigation";
import {houses} from "../../../lib/houseServer";
import HouseView from "../../../publishers/HouseView";
import s from "../../../publishers/house.module.css";
export const dynamic="force-dynamic";
export default async function Page({params}){
 const {lang,house}=await params;
 const [h]=await houses(house);
 if(!h)notFound();
 return <main className={s.page}><a href={"/"+lang+"/publishers"}>← Yayınevleri</a><HouseView house={h} lang={lang}/></main>;
}
