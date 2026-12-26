// Never send a claim code to the library view.
export function sealedCopy(row,book,workId,seal,editions){
  const verified=Boolean(row.verified===true && row.book_id && seal?.book_id===row.book_id &&
    row.seal_code?.trim() && seal.code===row.seal_code);
  const language=seal?.language_code?.trim().toLowerCase();
  const product=seal?.product_number?.trim();
  const versions=verified && workId ? editions.filter(e=>
    e.book_id===row.book_id && e.work_id===workId &&
    (product ? e.id===product && (!language || e.language===language) : language && e.language===language)
  ) : [];
  const edition=versions.length===1 ? versions[0] : null;
  const suffix=verified && row.seal_code.length>=10 ? row.seal_code.slice(-4) : "";
  return {
    id:row.id,book_id:row.book_id,book_slug:book?.slug,verified,
    sealHint:verified?"••••"+suffix:null,title:book?.title,author:book?.author,
    workId,editionId:edition?.id,language:edition?.language
  };
}

export function libraryHeaders(member,session){
  if(!member||!session)throw Error("Oturum gerekli.");
  return {"x-kevser-member":member,"x-kevser-session":session};
}
