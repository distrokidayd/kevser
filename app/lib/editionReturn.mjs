export function editionReturn(path){
  return path+"?islem=kitaplik#baski-secimi";
}

export function selectionMessage({owned,pending,paid,loading,error}){
  if(error)return "Kitaplığınız kontrol edilemedi. Yeniden deneyin.";
  if(loading)return "Kitaplığınız kontrol ediliyor…";
  if(owned)return "Bu baskı zaten kitaplığınızda.";
  if(pending)return "Bu baskı satın alınmayı bekliyor. Ödeme yapılmadı.";
  return paid
    ? "Baskıyı ve fiyatı kontrol edip kitaplığınıza ekleyin. Bu adımda ödeme yapılmaz."
    : "Bu ücretsiz baskıyı kitaplığınıza eklemek için seçiminizi onaylayın.";
}
