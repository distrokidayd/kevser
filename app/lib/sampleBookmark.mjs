import {popularScope} from "./popularLibrary.mjs";
const key=(work,member)=>"kevser:demo:reading:v2:"+popularScope(member)+":"+encodeURIComponent(work);
export function bookmark(storage,work,count,member){
 const n=Number(storage.getItem(key(work,member)));
 return Number.isInteger(n)&&n>=1&&n<=count?n:0;
}
export function markPage(storage,work,count,n,member){
 if(!Number.isInteger(n)||n<1||n>count)throw RangeError("Geçersiz sayfa");
 storage.setItem(key(work,member),String(n));
}
