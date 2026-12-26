export function inboxSessionMatches(headers,userId,sessionId){
  return typeof userId==="string"&&userId.length>0&&typeof sessionId==="string"&&sessionId.length>0&&
    headers.get("x-kevser-member")===userId&&headers.get("x-kevser-session")===sessionId;
}
const fail=status=>({status,body:{success:false}});
export async function inbox(db,userId,req){
  if(!userId)return fail(401);
  if(req.method==="GET"){
    const {data,error}=await db.from("user_notifications")
      .select("id,title,message,type,is_read,created_at")
      .eq("user_id",userId).order("created_at",{ascending:false});
    return error?fail(503):{status:200,body:{success:true,notifications:data||[]}};
  }
  if(req.method!=="PATCH")return fail(405);
  const {id}=await req.json().catch(()=>null)||{};
  if(typeof id!=="string"||!/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(id))return fail(400);
  const {data,error}=await db.from("user_notifications").update({is_read:true})
    .eq("user_id",userId).eq("id",id).select("id").maybeSingle();
  if(error)return fail(503);
  return data?{status:200,body:{success:true,id:data.id}}:fail(404);
}
