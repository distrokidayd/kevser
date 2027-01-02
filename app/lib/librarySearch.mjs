import {publisherBookRef} from "./publication.mjs";

export function editionCode(book){
  const code=book.edition_id??book.editionId??book.edition??book.classic_editions?.id;
  return typeof code==="string"&&/^\d+-[a-z]{2,3}(?:-[a-z0-9]{1,32})*$/.test(code)?code:"";
}

export function editionLabel(book){
  const code=editionCode(book);
  return code?" · Baskı kodu "+code:"";
}

export function copySections(copy){
  if(!copy.verified||(!publisherBookRef(copy.book_slug)&&(!copy.editionId||!copy.workId||!copy.language)))return [];
  return [
    {name:"Katkılar",suffix:"?sekme=katkilar#kitap-bolumleri"},
    {name:"Çeviriler",suffix:"?sekme=ceviriler#kitap-bolumleri"}
  ];
}

function fold(value) {
  return String(value ?? "").toLocaleLowerCase("tr").normalize("NFD")
    .replace(/\p{M}/gu, "").replaceAll("ı", "i").replace(/['’]/g, "");
}

export function librarySearch(items, copies, catalog, names, query, language, drafts=[],popular=[],comments=[]) {
  const works = new Map(catalog.map(book => [book.id, book]));
  const editions = items.map(item => {
    const ed = item.classic_editions;
    return {...item, ...works.get(ed?.work_id), language:ed?.language};
  });
  const sealed=copies.map(copy=>({...copy,original:works.get(copy.workId)?.original??copy.original}));
  const all = [...editions, ...sealed,...drafts,...popular,...comments];
  const terms = fold(query).trim().split(/\s+/);
  function matches(book) {
    if (language && book.language !== language) return false;
    const text = fold([book.title,book.author,book.original,book.book_slug,
      book.draftTitle,book.kind,book.section,editionCode(book),book.language,names[book.language]].join(" "));
    return terms.every(term => text.includes(term));
  }
  return {
    suggestions: [...new Set(all.filter(b=>!language||b.language===language).flatMap(b => [b.title,b.author,b.original,b.draftTitle,editionCode(b)]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"tr")),
    languages: [...new Set(all.map(b => b.language).filter(Boolean))].sort(),
    items: editions.filter(matches),
    copies: sealed.filter(matches),
    drafts: drafts.filter(matches),
    popular:popular.filter(matches),
    comments:comments.filter(matches)
  };
}

export function libraryDestinations(results,{booksReady=true,shelfReady=true}={}){
 const trial=results.items.filter(row=>row.trial).length;
 return [
   ["hesap-klasikleri","Hesaptaki klasikler",shelfReady?results.items.length-trial:0],
   ["deneme-klasikleri","Deneme rafı",shelfReady?trial:0],
   ["muhurlu-nushalar","Mühürlü nüshalar",booksReady?results.copies.length:0],
   ["populer-raf","Popüler kitaplar",results.popular.length],
   ["katki-taslaklari","Katkı taslakları",results.comments.length],
   ["ceviri-taslaklari","Çeviri taslakları",results.drafts.length]
 ].filter(([, ,count])=>count>0);
}
