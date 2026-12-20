import {popularScope} from "./popularLibrary.mjs";
const key=(work,member)=>"kevser:demo:reading:v2:"+popularScope(member)+":"+encodeURIComponent(work);
// Only these four Turkish editions used the original authorless bookmarks.
const legacy=new Map([
  [
    "/tr/books/ada-ural/ruzgarin-defteri/tr",
    "ruzgarin-defteri"
  ],
  [
    "/tr/books/ekin-tuna/kiyida-bir-ev/tr",
    "kiyida-bir-ev"
  ],
  [
    "/tr/books/selim-derin/sessiz-haritalar/tr",
    "sessiz-haritalar"
  ],
  [
    "/tr/books/idil-aras/gecenin-esigi/tr",
    "gecenin-esigi"
  ]
]);
export function bookmark(storage,work,count,member){
 const value=storage.getItem(key(work,member));
 const n=Number(value??(legacy.has(work)?storage.getItem(key(legacy.get(work),member)):null));
 return Number.isInteger(n)&&n>=1&&n<=count?n:0;
}
export function markPage(storage,work,count,n,member){
 if(!Number.isInteger(n)||n<1||n>count)throw RangeError("Geçersiz sayfa");
 storage.setItem(key(work,member),String(n));
}
