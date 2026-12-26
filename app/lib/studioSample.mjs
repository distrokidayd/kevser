// Synthetic fixtures only. No publisher account or live selection.
const ordered=[
 {"id":"genel","target":"book","title":"Kuyudan denize","type":"İnceleme","byline":"Eylül A.","paragraphs":["Avlu, kuyu ve akarsu. Her biri bir öncekinden biraz daha geniş bir göğe açılıyor. Bu üç şiiri birbirine bağlayan, suyun aldığı biçimler kadar okurun her seferinde başka bir yere bakması."],"permission":"test-only"},
 {"id":"serh","target":["r12","r12"],"title":"İki ayrı gök","type":"Şerh","byline":"Selin T.","paragraphs":["Üçüncü dizede gök hâlâ yerinde. Öyleyse kaybolan ne?","Son dize beni yeniden ilk dizeye, suya eğilen kişiye götürüyor. Kaybolan, göğün bir anlığına avucuna sığdığı o kısa an."],"quote":"Ben hangi göğü kaybettim bu gece?","permission":"test-only"},
 {"id":"aralik","target":["r11","r13"],"title":"Akşamdan sabaha","type":"İnceleme","byline":"Suna K.","paragraphs":["İlkinde bir taş, ikincisinde rüzgâr, üçüncüsünde bir kanat suya dokunuyor. Üç şiiri bir arada okurken zamanı bu üç küçük hareketle ölçtüm."],"permission":"test-only"},
 {"id":"avuc","target":["r12","r12"],"title":"Avuca sığan yıldız","type":"İnceleme","byline":"Cem D.","paragraphs":["Bir yıldızı tutmak için avucumu kapattığımda içindeki suyun parmaklarımın arasından geçtiğini düşündüm. Şiirin en küçük hareketinde kaybın ilk işareti var."],"permission":"test-only"}
];
const series={publisherId:"yayin-01",workId:"eser-01",translationId:"ceviri-tr-01"};
export function example(n){
 if(n!==2&&n!==3)throw Error("UNKNOWN_EDITION");
 return {...series,eventId:"deneme-00"+n,previousEditionId:"baski-0"+(n-1),editionId:"baski-0"+n,
   editionNumber:n,selectionVersion:1,language:"tr",
   approval:{id:"onay-0"+n,scope:"draft-only",publish:false},
   contributions:structuredClone(n===2?ordered.slice(0,3):ordered.slice(3))};
}

export function samplePages(number){
 const rows=example(number).contributions;
 const previous=number===3?example(2).contributions:[];
 return [...previous,...rows].map((row,index)=>({
   ...row,added:index>=previous.length,
   section:row.target==="book"?"Bütün kitap":[...new Set(row.target)].map(s=>s.slice(1)).join("–")+". rubai"
 }));
}
