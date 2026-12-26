import {databaseKey,profileReadMatches,profileReadFailure} from "../../lib/previewKey.mjs";
import {sealedCopy} from "../../lib/sealedCopy.mjs";
import { auth } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";
import {workPaths} from "../../lib/classicLabels";
import {memberSeals} from "../../lib/memberSeals";

export async function GET(request) {
  try {
    const { userId,sessionId } = await auth();

    if (!userId) {
      return Response.json(
        { success: false, error: "Giriş yapılmamış." },
        { status: 401 }
      );
    }

    if(!profileReadMatches({userId,sessionId},request.headers))return profileReadFailure(409);
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      databaseKey(process.env)
    );

    const { data, error } = await supabase
      .from("user_books")
      .select("id,book_id,seal_code,verified")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      return Response.json(
        { success: false, error: "Kitaplık yüklenemedi." },
        { status: 500 }
      );
    }

    const ids = [...new Set(data.map(row => row.book_id).filter(Boolean))];
    const metadata = ids.length ? await supabase.from("books").select("id,title,author,slug").in("id",ids) : {data:[]};
    if(metadata.error) return Response.json({success:false,error:"Eser bilgileri yüklenemedi."},{status:503});
    const byId = new Map(metadata.data.map(book=>[book.id,book]));
    const catalog = new Map(Object.entries(workPaths).map(([id,path])=>[path.join("-"),id]));
    const sealByCopy=await memberSeals(supabase,userId,data);
    if(!sealByCopy)return Response.json({success:false,error:"Mühür bilgileri yüklenemedi."},{status:503});
    const editions=ids.length ? await supabase.from("classic_editions").select("id,book_id,work_id,language").in("book_id",ids) : {data:[]};
    if(editions.error)return Response.json({success:false,error:"Baskılar yüklenemedi."},{status:503});
    return Response.json({
      success: true,
      books: data.map(row=>{
        const book=byId.get(row.book_id);
        const workId=catalog.get(book?.slug);
        const seal=sealByCopy.get(row.id);
        return sealedCopy(row,book,workId,seal,editions.data);
      }),
    },{headers:{"Cache-Control":"private, no-store"}});
  } catch (err) {
    return Response.json(
      { success: false, error: "Kitaplık yüklenemedi." },
      { status: 500 }
    );
  }
}
