import {classicDb} from "../../lib/classicServer";

export async function GET(request) {
  return listComments(new URL(request.url).searchParams.get("book"));
}

export async function POST(request) {
  const body = await request.json().catch(() => null);
  return listComments(body?.book_slug);
}

async function listComments(slug) {
  if (typeof slug !== "string" || !slug.trim()) {
    return Response.json({ok:false,error:"Kitap belirtilmedi."},{status:400});
  }
  const db=classicDb();
  const rows=[];
  const pageSize=500;
  for(let offset=0; ; offset+=pageSize){
    const {data,error}=await db.rpc("book_comment_sections",{p_slug:slug})
      .order("score",{ascending:false}).order("created_at",{ascending:false,nullsFirst:false})
      .order("id").range(offset,offset+pageSize-1);
    if(error)return Response.json({ok:false,error:"Katkılar yüklenemedi."},{status:503});
    rows.push(...data);
    if(data.length<pageSize)break;
  }
  return Response.json({ok:true,data:rows},{headers:{"Cache-Control":"no-store"}});
}
