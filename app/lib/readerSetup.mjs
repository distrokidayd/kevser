import {messagesEnabled,roomsEnabled} from "./readerFeatures.mjs";
import {databaseKey} from "./previewKey.mjs";
import {previewSealsOnly} from "./sealPreview.mjs";

// Only fixed labels and booleans leave the server. No database or storage requests.
export function readerSetup(env){
 const preview=env.VERCEL_ENV==="preview";
 const isolated=!previewSealsOnly(env);
 let database=false;
 try{database=isolated&&!!env.NEXT_PUBLIC_SUPABASE_URL&&!!databaseKey(env)}catch{}
 const relations=isolated&&env.KEVSER_READER_RELATIONS==="enabled";
 const rows=[
  ["Veritabanı bağlantı ayarları",database,preview?"Ayrı test projesinin adresini ve sunucu erişimini kontrol edin.":"Supabase adresini ve sunucu erişimini kontrol edin."],
  ["Kitap grubu ve etkinlikler",roomsEnabled(env),"KEVSER_BOOK_ROOMS"],
  ["Takip ve arkadaşlık",relations,"KEVSER_READER_RELATIONS"],
  ["Özel yazışma",messagesEnabled(env),!preview?"Yalnızca korumalı önizlemede kullanılabilir.":!relations?"Önce takip ve arkadaşlık açılmalı.":"KEVSER_READER_MESSAGES"]
 ];
 return {environment:preview?"Önizleme":env.VERCEL_ENV==="production"?"Canlı":"Yerel",rows};
}
