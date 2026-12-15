const key=work=>"kevser:demo:reading:v1:"+work;
export function bookmark(storage,work,count){
 const n=Number(storage.getItem(key(work)));
 return Number.isInteger(n)&&n>=1&&n<=count?n:0;
}
export function markPage(storage,work,count,n){
 if(!Number.isInteger(n)||n<1||n>count)throw RangeError("Geçersiz sayfa");
 storage.setItem(key(work),String(n));
}
