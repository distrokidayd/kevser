export function replyPages(text,limit=250){
 if(!Number.isInteger(limit)||limit<1)throw new RangeError("limit");
 const pages=[];
 let start=0,count=0;
 for(const match of text.matchAll(/\S+/gu)){
   if(count===limit){pages.push(text.slice(start,match.index));start=match.index;count=0}
   count++;
 }
 pages.push(text.slice(start));
 return pages;
}
