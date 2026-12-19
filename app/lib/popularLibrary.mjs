// Older shared records have no owner. Never assign them to the next reader.
export function popularScope(member){
 return member?"member:"+encodeURIComponent(member):"guest";
}
export const shelfKey=member=>"kevser:demo:popular:v2:"+popularScope(member);

export function renderPopular(html,samples,member){
 const key=JSON.stringify(shelfKey(member));
 return html.replace('/*SHELF*/"kevser:demo:popular:v2:guest"',()=>key)
   .replace("/*SAMPLES*/[]",()=>JSON.stringify(samples).replaceAll("<","\\u003c"));
}

export function readPopular(storage,samples,member){
 const saved=JSON.parse(storage.getItem(shelfKey(member))||"[]");
 if(!Array.isArray(saved))throw Error("Invalid shelf");
 const selected=new Set(saved);
 return samples.filter(([title])=>selected.has(title)).map(([title,author,type,price,color,sun,summary,writer,work])=>({
   title,author,type,price,color,language:"tr",href:"/tr/books/"+writer+"/"+work+"/tr"
 }));
}

export function changePopular(storage,samples,title,add,member){
 const current=new Set(readPopular(storage,samples,member).map(book=>book.title));
 if(!samples.some(sample=>sample[0]===title))throw Error("Unknown sample");
 if(add)current.add(title);else current.delete(title);
 storage.setItem(shelfKey(member),JSON.stringify([...current]));
 return readPopular(storage,samples,member);
}
