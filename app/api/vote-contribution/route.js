import {matchesReader} from "../../lib/readerReplies.mjs";
import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";
import {sameVoter} from "../../lib/voteReturn.mjs";

export async function POST(request) {
  if(previewSealsOnly(process.env))return Response.json({error:"Bu önizlemede gerçek oylama kapalı. Örnek oyları deneyebilirsiniz."},{status:403});
  const session=await auth();
 const {userId}=session;
  if (!userId) return Response.json({error:"Oy vermek için giriş yapın."},{status:401});
  if(!matchesReader(request.headers,session))return Response.json({error:"Oturum değişti. Sayfayı yenileyin."},{status:409});
 const body = await request.json().catch(()=>null);
  if(!sameVoter(userId,body))return Response.json({error:"Oturum değişti. Sayfayı yenileyip oy penceresini tekrar açın."},{status:409});
  const value = body?.value;
  if (typeof body?.contribution_id !== "string" ||
      (value !== undefined && (!Number.isInteger(value) || !value || Math.abs(value)>100))) {
    return Response.json({error:"1 ile 100 arasında bir puan seçin."},{status:400});
  }
  const db=classicDb();
  const published=await db.from("book_selection_entries").select("edition").eq("contribution_id",body.contribution_id).maybeSingle();
  if(published.error)return Response.json({error:"Baskı kontrol edilemedi."},{status:503});
  if(published.data)return Response.json({error:"Bu katkı daha önce yayımlandı."},{status:409});
  const {data:target}=await db.from("contributions").select("type").eq("id",body.contribution_id).maybeSingle();
  if(!target || target.type==="translation")return Response.json({error:"Oylamaya kapalı."},{status:403});
  const {data,error} = await db.rpc("book_vote",{
    p_member:userId, p_id:body.contribution_id, p_value:value??null, p_expected:body.expected??null
  });
  if (!error) return Response.json(data,{headers:{"Cache-Control":"private, no-store"}});
  const messages = {
    P1101:"Bu katkı oylamaya kapalı.",
    P1102:"Oy veya bakiye değişti. Güncel hesabı kontrol edip yeniden onaylayın.",
    P1103:"Günlük puanınız yetersiz.",
    "23503":"Önce üye profilinizi tamamlayın."
  };
  return Response.json({error:messages[error.code]||"Oy işlemi tamamlanamadı.",refresh:error.code==="P1102"},{status:409});
}
