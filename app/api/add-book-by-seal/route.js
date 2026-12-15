import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";

export async function POST(request) {
  const {userId}=await auth();
  if(!userId)return Response.json({ok:false,error:"Mühür eklemek için giriş yapın."},{status:401});
  const body=await request.json().catch(()=>null);
  const code=typeof body?.seal_code==="string"?body.seal_code.trim():"";
  if(!code || code.length>512)return Response.json({ok:false,error:"Mühür kodunu kontrol edin."},{status:400});
  const {data,error}=await classicDb().rpc("claim_book_seal",{p_member:userId,p_code:code});
  if(error)return Response.json({ok:false,error:"Mühür şu anda doğrulanamadı. Tekrar deneyin."},{status:503});
  if(data==="taken")return Response.json({ok:false,error:"Bu mühür daha önce kullanılmış."},{status:409});
  if(data==="invalid")return Response.json({ok:false,error:"Kodla eşleşen bir nüsha bulunamadı."},{status:404});
  const alreadyAdded=data==="already";
  return Response.json({ok:true,alreadyAdded,message:alreadyAdded?"Bu eser zaten mühürlü kitaplarınızda.":"Mühür doğrulandı. Kitap hesabınıza eklendi."});
}
