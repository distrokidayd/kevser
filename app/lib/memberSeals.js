// Works before and after the active_book_seals migration.
export async function memberSeals(db,userId,copies){
  const codes=[...new Set(copies.filter(row=>row.verified===true && row.seal_code?.trim()).map(row=>row.seal_code))];
  const seals=new Map();
  for(let i=0;i<codes.length;i+=75){
    const {data,error}=await db.from("seal_codes").select("code,book_id,language_code,product_number")
      .eq("used_by",userId).eq("is_used",true).in("code",codes.slice(i,i+75));
    if(error)return null;
    for(const seal of data)seals.set(seal.code,seal);
  }
  const result=new Map();
  for(const copy of copies){
    const seal=seals.get(copy.seal_code);
    if(copy.verified===true && copy.book_id && seal?.book_id===copy.book_id)result.set(copy.id,seal);
  }
  return result;
}
