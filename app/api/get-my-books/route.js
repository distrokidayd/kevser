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
    const codes=data.map(row=>row.seal_code).filter(Boolean);
    const seals=codes.length ? await supabase.from("seal_codes").select("code,book_id,language_code,product_number").in("code",codes) : {data:[]};
    if(seals.error)return Response.json({success:false,error:"Mühür bilgileri yüklenemedi."},{status:503});
    const sealByCode=new Map(seals.data.map(seal=>[seal.code,seal]));
    const editions=ids.length ? await supabase.from("classic_editions").select("id,book_id,work_id,language").in("book_id",ids) : {data:[]};
    if(editions.error)return Response.json({success:false,error:"Baskılar yüklenemedi."},{status:503});
    return Response.json({
      success: true,
      books: data.map(row=>{
        const book=byId.get(row.book_id);
        const workId=catalog.get(book?.slug);
        const seal=sealByCode.get(row.seal_code);
        const language=seal?.book_id===row.book_id ? seal?.language_code?.trim().toLowerCase() : null;
        const versions=editions.data.filter(e=>e.book_id===row.book_id && e.work_id===workId);
        const matching=versions.filter(e=>e.language===language);
        const edition=seal && seal.book_id===row.book_id && (seal.product_number
          ? versions.find(e=>e.id===seal.product_number && (!language || e.language===language))
          : matching.length===1 && matching[0]);
        return {id:row.id,book_id:row.book_id,book_slug:row.book_slug,seal_code:row.seal_code,
          verified:!!row.verified && !!seal && seal.book_id===row.book_id,
          title:book?.title,author:book?.author,workId,editionId:edition?.id,language:edition?.language};
      }),
    },{headers:{"Cache-Control":"private, no-store"}});
  } catch (err) {
    return Response.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
