import {redirect} from "next/navigation";
export default async function Publisher({params}){
 const {lang}=await params;
 redirect("/"+lang+"/profile?sekme=yayinci");
}
