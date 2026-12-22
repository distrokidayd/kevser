// Each active reply (including continuations) contributes its direct score once.
export function scoreSummary(score, replies){
  const main=Number(score??0);
  const seen=new Set();
  let delta=0;
  for(const reply of replies){
    if(reply.status && reply.status!=="active") continue;
    if(reply.id!=null && seen.has(reply.id)) continue;
    seen.add(reply.id);
    delta+=Number(reply.score??0);
  }
  const overall=main+delta;
  return {main,overall,display:delta>0?overall:"--"};
}

export function firstSelection(rows,{minimumMain=200,minimumOverall=300}={}){
  const unique=new Map(rows.map(row=>[row.id,row]));
  const eligible=[...unique.values()].filter(r=>r.main>=minimumMain||r.overall>=minimumOverall);
  eligible.sort((a,b)=>b.main-a.main||Date.parse(b.created_at)-Date.parse(a.created_at)||String(a.id).localeCompare(String(b.id)));
  return {count:eligible.length,selected:eligible.length>=40?eligible.slice(0,20):[]};
}

export function replyPoints(reply,unavailable=false){
 if(unavailable)return {direct:"…",thread:"…"};
 const format=n=>Number.isSafeInteger(n)&&n!==0?n.toLocaleString("tr-TR"):"–";
 return {direct:format(reply.withdrawn?0:reply.score),thread:format(reply.overall)};
}

export function linkedSummary(row){
 const totals=row.linkedTotals;
 if(!Number.isSafeInteger(totals?.count)||totals.count<0||!Number.isSafeInteger(totals.delta))return null;
 return {count:totals.count,display:scoreSummary(row.score,[{score:totals.delta}]).display};
}

export function scoreExplanation(main,delta,round){
 const ready=Number.isSafeInteger(delta);
 const total=ready?main+delta:null;
 const format=n=>n.toLocaleString("tr-TR");
 const lines=[ready?delta>0?
   "Asıl puan "+format(main)+" + yanıtların net puanı "+format(delta)+" = "+format(total)+" genel puan.":
   "Yanıtların net puanı "+format(delta)+". Yanıtlar puanı artırmadığında genel puan yerine -- gösterilir.":
   "Yanıtların güncel toplamı alınamadı."];
 if(Number.isSafeInteger(round?.minimumMain)&&Number.isSafeInteger(round?.minimumOverall)){
   const reason=main>=round.minimumMain?"Asıl puan eşiği karşılanıyor.":
     !ready?"Genel puan eşiği henüz kontrol edilemedi.":
     total>=round.minimumOverall?"Yalnız genel puan eşiği karşılanıyor.":"İki eşik de henüz karşılanmıyor.";
   lines.push("Adaylık için en az "+format(round.minimumMain)+" asıl puan veya "+format(round.minimumOverall)+" genel puan gerekir. "+reason);
 }
 lines.push("Baskı sıralamasında yalnız asıl puan kullanılır. Kitap mührü ana katkıdaki oyu dört katına çıkarır. Yanıt ve devam oyları bir kat sayılır.");
 return lines;
}
