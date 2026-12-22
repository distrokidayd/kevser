import {auth} from "@clerk/nextjs/server";
import {notFound} from "next/navigation";
export default async function AdminLayout({children}){
 const {userId}=await auth();
 if(!userId||userId!==process.env.ADMIN_USER_ID)notFound();
 return children;
}
