import {classicDb} from "../../lib/classicServer";
import {workPaths} from "../../lib/classicLabels";

const slugs = new Set(Object.values(workPaths).map(path => path.join("-")));

export async function GET(request) {
  const slug = new URL(request.url).searchParams.get("book");
  if (!slugs.has(slug)) {
    return Response.json({error:"Kitap bulunamadı."}, {status:404});
  }
  const {data,error} = await classicDb().rpc("book_selection_progress", {p_slug:slug});
  if (error) {
    return Response.json({error:"Baskı bilgisi alınamadı."}, {status:503});
  }
  return Response.json(data, {headers:{"Cache-Control":"no-store"}});
}
