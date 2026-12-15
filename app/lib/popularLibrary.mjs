const key="kevser:demo:popular:v1";

export function readPopular(storage,samples){
 const saved=JSON.parse(storage.getItem(key)||"[]");
 if(!Array.isArray(saved))throw Error("Invalid shelf");
 const selected=new Set(saved);
 return samples.filter(([title])=>selected.has(title)).map(([title,author,type,price,color,sun,summary,writer,work])=>({
   title,author,type,price,color,language:"tr",href:"/tr/books/"+writer+"/"+work+"/tr"
 }));
}

export function changePopular(storage,samples,title,add){
 const current=new Set(readPopular(storage,samples).map(book=>book.title));
 if(!samples.some(sample=>sample[0]===title))throw Error("Unknown sample");
 if(add)current.add(title);else current.delete(title);
 storage.setItem(key,JSON.stringify([...current]));
 return readPopular(storage,samples);
}
