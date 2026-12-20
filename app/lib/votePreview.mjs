export function voteLimit({previous,positive,negative},direction){
  const available=direction===1?positive:negative;
  return Math.min(100,available+Math.max(0,previous*direction));
}

export function readPoints(raw){
  return /^(?:[1-9]\d?|100)$/.test(String(raw))?Number(raw):null;
}

// Only the amount charged in the current period can be returned.
export function votePreview(balance, direction, points) {
  const {previous, paid, positive, negative, factor} = balance;
  const same = Math.sign(previous) === direction;
  const cost = same ? Math.max(-paid, points - Math.abs(previous)) : points;
  const refund = same ? 0 : paid;
  const afterPositive = positive + (direction > 0 ? -cost : refund);
  const afterNegative = negative + (direction < 0 ? -cost : refund);
  return {
    cost, refund, afterPositive, afterNegative, score: direction * points * factor,
    allowed: Number.isInteger(points) && points >= 1 && points <= 100 &&
      Math.abs(direction) === 1 && Math.min(afterPositive, afterNegative) >= 0
  };
}

export function dailyVoteUsage({positive,negative}){
 if(![positive,negative].every(n=>Number.isInteger(n)&&n>=0&&n<=100))return null;
 return {positive:100-positive,negative:100-negative};
}

export function voteContext(reply,total,factor){
 return {
   score:Number.isSafeInteger(total)&&!(reply&&total===0)?total.toLocaleString("tr-TR"):"—",
   label:reply?"Yanıt puanı":"Asıl yorum puanı",
   weight:reply?"Yanıt oyları mühürden bağımsız olarak ×1 sayılır.":factor===4?"Bu kitaptaki mühürlü oyunuz ×4 sayılır.":"Bu oy için mühür çarpanı uygulanmıyor (×1)."
 };
}

export function voteReceipt(result,reply){
 const {score,positive,negative}=result;
 if(![score,positive,negative].every(Number.isSafeInteger))return "Oyunuz kaydedildi.";
 return (reply?"Yanıt":"Katkı")+" oyunuz kaydedildi ("+(score>0?"+":"")+score+"). İşlem sonrası "+positive+" olumlu, "+negative+" olumsuz puan kaldı.";
}

// A lost response may follow a committed vote. Only read back the balance.
export async function submitVoteOnce(request,change){
 let result;
 try{
   result=await request(change);
 }catch(error){
   if(!error.refresh&&!error.uncertain)throw error;
   let balance;
   try{balance=await request({})}catch{
     return {balance:null,message:"Oy durumu doğrulanamadı. Tekrar oy vermeden önce pencereyi yeniden açıp mevcut oyunuzu kontrol edin."};
   }
   const message=error.uncertain?
     (balance.previous===change.value?
       "Seçtiğiniz puan mevcut oyunuzla aynı. Tekrar onaylamanız gerekmiyor.":
       "İşlem yanıtı alınamadı. Güncel oyunuzu ve bakiyenizi kontrol edip gerekirse yeniden onaylayın."):
     "Oy veya bakiye değişti. Güncel bilgileri kontrol edip yeniden onaylayın.";
   return {balance,message};
 }
 return {result};
}
