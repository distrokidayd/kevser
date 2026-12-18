// Only announce catalogue additions with an existing book route and an available edition.
export async function authorUpdates(db,rows,works,paths,now=Date.now()){
 const authors=new Set(rows.filter(r=>r.kind==="author"&&Number.isFinite(Date.parse(r.since))).map(r=>r.target));
 const matches=works.filter(w=>authors.has(w.author)&&paths[w.id]);
 if(!matches.length)return rows;
 const slug=w=>paths[w.id].join("-");
 const [books,editions]=await Promise.all([
   db.from("books").select("slug,author,created_at").in("slug",matches.map(slug)),
   db.from("classic_editions").select("work_id,language,is_original").in("work_id",matches.map(w=>w.id))
 ]);
 if(books.error||editions.error)throw Error("catalog");
 return rows.map(row=>{
   if(row.kind!=="author")return row;
   const updates=matches.flatMap(w=>{
     if(w.author!==row.target)return [];
     const book=books.data.find(b=>b.slug===slug(w)&&b.author===w.author);
     const date=Date.parse(book?.created_at);
     if(!(date>Date.parse(row.since)&&date<=now))return [];
     const copies=editions.data.filter(e=>e.work_id===w.id&&e.language);
     const edition=copies.find(e=>e.is_original)||copies.sort((a,b)=>a.language.localeCompare(b.language))[0];
     return edition?[{id:w.id,title:w.title,language:edition.language,date}]:[];
   }).sort((a,b)=>b.date-a.date);
   return {...row,updates};
 });
}
