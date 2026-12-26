import {profileReadMatches,profileReadFailure} from "../../lib/previewKey.mjs";
import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";

export async function POST(request) {
  if(previewSealsOnly(process.env))return Response.json({ok:false,error:"Önizlemede yalnızca örnek mühürlerle deneme yapabilirsiniz."},{status:403});
  const {userId,sessionId}=await auth();
  if(!userId)return Response.json({ok:false,error:"Mühür eklemek için giriş yapın."},{status:401});
  if(!profileReadMatches({userId,sessionId},request.headers))return profileReadFailure(409);
  const body=await request.json().catch(()=>null);
  const code=typeof body?.seal_code==="string"?body.seal_code.trim():"";
  if(!code || code.length>512)return Response.json({ok:false,error:"Mühür kodunu kontrol edin."},{status:400});
  const target=body.target;
  if(target!==undefined&&(typeof target!=="string"||!target.trim()||target.length>300))
    return Response.json({ok:false,error:"Eser bilgisini kontrol edin."},{status:400});
  const params={p_member:userId,p_code:code};
  const {data,error}=target===undefined
    ?await classicDb().rpc("claim_book_seal",params)
    :await classicDb().rpc("claim_target_seal",{...params,p_slug:target});
  if(error)return Response.json({ok:false,error:"Mühür şu anda doğrulanamadı. Tekrar deneyin."},{status:503});
  if(data==="mismatch")return Response.json({ok:false,error:"Bu mühür seçtiğiniz esere ait değil. Kod kullanılmadı. Kitabın içindeki kodu kontrol edin."},{status:409});
  if(data==="taken")return Response.json({ok:false,error:"Bu mühür daha önce kullanılmış."},{status:409});
  if(data==="invalid")return Response.json({ok:false,error:"Kodla eşleşen bir nüsha bulunamadı."},{status:404});
  if(data!=="claimed"&&data!=="already")return Response.json({ok:false,error:"Mühür doğrulanamadı."},{status:503});
  const alreadyAdded=data==="already";
  return Response.json({ok:true,alreadyAdded,message:alreadyAdded?"Bu mühürlü nüsha zaten kitaplığınızda.":"Mühür doğrulandı. Nüsha kitaplığınıza eklendi."});
}
