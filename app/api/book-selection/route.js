import {classicDb} from "../../lib/classicServer";
import {workPaths} from "../../lib/classicLabels";

const slugs = new Set(Object.values(workPaths).map(path => path.join("-")));

export async function GET(request) {
  const slug = new URL(request.url).searchParams.get("book");
  if (!slugs.has(slug)) {
    return Response.json({error:"Kitap bulunamadı."}, {status:404});
  }
  const db=classicDb();
  const {data,error} = await db.rpc("book_selection_progress", {p_slug:slug});
  if (error) {
    return Response.json({error:"Baskı bilgisi alınamadı."}, {status:503});
  }
  // A language may have no visible entries in a published issue.
  // Read the issue numbers independently from the filtered contributions.
  const history=await db.from("book_selection_rounds")
    .select("edition,published_at,books!inner(slug)")
    .eq("books.slug",slug).lt("edition",data.edition).order("edition");
  const archive=history.error?null:history.data.map(({edition,published_at})=>({edition,published_at}));
  return Response.json({...data,archive}, {headers:{"Cache-Control":"no-store"}});
}
