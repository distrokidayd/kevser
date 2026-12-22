import {classicDb} from "../../lib/classicServer";

export async function GET(request){
 const send=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
 if(process.env.KEVSER_VOTE_HISTORY!=="enabled")return send({enabled:false});
 const id=new URL(request.url).searchParams.get("id");
 if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id||""))return send({},400);
 const {data,error}=await classicDb().from("contribution_score_days")
   .select("day,opening,high,low,closing,contributions!inner(status,type)")
   .eq("contribution_id",id).eq("contributions.status","active").neq("contributions.type","translation")
   .order("day",{ascending:false}).limit(14);
 if(error)return send({},503);
 return send({enabled:true,days:data.reverse().map(({day,opening,high,low,closing})=>({day,opening,high,low,closing}))});
}
