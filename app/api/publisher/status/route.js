import {memberStudio} from "../../../lib/publisherStateServer";
export async function GET(){
  try{
    const state=await memberStudio();
    if(!state)return Response.json({},{status:401});
    return Response.json({approved:state.approved,status:state.status},{headers:{"Cache-Control":"private, no-store"}});
  }catch{return Response.json({},{status:503})}
}
