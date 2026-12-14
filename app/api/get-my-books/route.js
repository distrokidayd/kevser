import { auth } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";
import {workPaths} from "../../lib/classicLabels";

export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return Response.json(
        { success: false, error: "Giriş yapılmamış." },
        { status: 401 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    const { data, error } = await supabase
      .from("user_books")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      return Response.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    const ids = [...new Set(data.map(row => row.book_id).filter(Boolean))];
    const metadata = ids.length ? await supabase.from("books").select("id,title,author,slug").in("id",ids) : {data:[]};
    if(metadata.error) return Response.json({success:false,error:"Eser bilgileri yüklenemedi."},{status:503});
    const byId = new Map(metadata.data.map(book=>[book.id,book]));
    const catalog = new Map(Object.entries(workPaths).map(([id,path])=>[path.join("-"),id]));
    return Response.json({
      success: true,
      books: data.map(row=>{
        const book=byId.get(row.book_id);
        return {...row,title:book?.title,author:book?.author,workId:catalog.get(book?.slug)};
      }),
    },{headers:{"Cache-Control":"private, no-store"}});
  } catch (err) {
    return Response.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
