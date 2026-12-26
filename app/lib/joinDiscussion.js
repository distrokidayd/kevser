import {matchesReader} from "./readerReplies.mjs";
import {languageNames} from "./classicLabels";
import {auth} from "@clerk/nextjs/server";
import {classicDb} from "./classicServer";
import {previewSealsOnly} from "./sealPreview.mjs";

export async function joinDiscussion(request,reply) {
  if(previewSealsOnly(process.env))return Response.json({ok:false,error:"Önizlemede yanıt gönderimi kapalı."},{status:409});
  const session=await auth();
  const {userId}=session;
  if(!userId)return Response.json({error:"Yanıt vermek için giriş yapın."},{status:401});
  if(!matchesReader(request.headers,session))return Response.json({ok:false,error:"Oturum değişti. Gönderim yapılmadı. Sayfayı yenileyin."},{status:409});
  const body=await request.json().catch(()=>null);
  if(reply&&body?.member!==userId)return Response.json({ok:false,error:"Oturum değişti. Yanıtı göndermeden önce sayfayı yenileyin."},{status:409});
  const content=typeof body?.content==="string"?body.content.trim():"";
  if(!body || (!body.contribution_id && !body.thread_id) || (reply && !content)){
    return Response.json({error:"Başlığı ve yanıt metnini kontrol edin."},{status:400});
  }
  const continuation=body.root_reply_id!=null;
  if(continuation&&(!reply||!body.contribution_id||body.thread_id||!body.request_id)){
    return Response.json({error:"İlgili yanıtı kontrol edin."},{status:400});
  }
  const fields=body.fields;
  if(fields!=null&&(!reply||!body.request_id||!body.contribution_id||body.thread_id||
    typeof fields.title!=="string"||fields.title.length>60||typeof fields.summary!=="string"||
    fields.summary.length>140||typeof fields.language!=="string"||!Object.hasOwn(languageNames,fields.language))){
    return Response.json({error:"Başlık, açıklama ve dili kontrol edin."},{status:400});
  }
  const {data,error}=fields?await classicDb().rpc("write_reader_reply",{
    p_member:userId,p_contribution:body.contribution_id,p_root:body.root_reply_id??null,
    p_content:content,p_request:body.request_id,p_title:fields.title.trim(),
    p_summary:fields.summary.trim(),p_language:fields.language
  }):continuation?await classicDb().rpc("continue_reply",{
    p_member:userId,p_contribution:body.contribution_id,p_root:body.root_reply_id,
    p_content:content,p_request:body.request_id
  }):await classicDb().rpc("join_book_discussion",{
    p_member:userId,p_contribution:body.contribution_id??null,p_thread:body.thread_id??null,
    p_content:reply?content:null,p_request:body.request_id??null
  });
  if(error?.code==="P1003")return Response.json({error:"Bu dizide yalnızca ilk yorum sahibi ve ilk yanıt sahibi yanıt verebilir."},{status:403});
  if(error?.code==="P1001")return Response.json({error:"Bu katkıya şu anda yanıt verilemiyor."},{status:403});
  if(error)return Response.json({error:"İşlem tamamlanamadı. Tekrar deneyin."},{status:409});
  return Response.json({ok:true,thread_id:data});
}
