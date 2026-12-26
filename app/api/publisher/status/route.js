import {memberStudio} from "../../../lib/publisherStateServer";
export async function GET(request){
  try{
    const state=await memberStudio(request);
    if(!state)return Response.json({},{status:401});
    return Response.json({approved:state.approved,status:state.status},{headers:{"Cache-Control":"private, no-store"}});
  }catch{return Response.json({},{status:503})}
}
