import {previewSealsOnly} from "./sealPreview.mjs";
import {importEnabled} from "./suhufInbound.mjs";
import {replyMediaEnabled} from "./replyMedia.mjs";

export function guide(env){
 if(env.VERCEL_ENV!=="preview")return null;
 const isolated=!previewSealsOnly(env);
 const enabled=key=>isolated&&env[key]==="enabled";
 const message=isolated?"Ayrı deneme ortamı tanımlı. İşlemleri deneme hesabıyla kontrol edin.":
   env.KEVSER_TEST_SUPABASE_REF?"Test projesi doğrulanamadı. Proje kimliği ile bağlantı adresini kontrol edin. Üye kayıtları değiştirilemez.":
   "Ayrı test veritabanı tanımlı değil. Örnekleri deneyebilirsiniz. Üye kayıtları değiştirilemez.";
 return {isolated,message,features:[
   ["Yazılı katkı ve baskı bağlantıları",enabled("KEVSER_WRITTEN_V2")],
   ["Günlük oy geçmişi",enabled("KEVSER_VOTE_HISTORY")],
   ["Baskıdaki yazar ve çevirmen profilleri",enabled("KEVSER_READER_RELATIONS")&&enabled("KEVSER_EDITION_CREDITS")],
   ["Yayıncı başvuru kaydı",enabled("KEVSER_PUBLISHER_APPLY")],
   ["Yayıncı sözleşmesi düzenleme",enabled("KEVSER_PUBLISHER_AGREEMENT")],
   ["Yayıncı başvurusu ve şikâyet inceleme",enabled("KEVSER_PUBLISHER_REVIEW")],
   ["Yanıt oylaması",enabled("KEVSER_REPLY_VOTES")],
   ["Yanıt dizileri ve baskıya önerme",enabled("KEVSER_REPLY_AUTHOR")],
   ["Sesli ve görüntülü yanıt",replyMediaEnabled(env)],
   ["Kendi katkını silme",enabled("KEVSER_OWNER_REMOVAL")],
   ["Takip ve arkadaşlık",enabled("KEVSER_READER_RELATIONS")],
   ["Kitap sohbeti ve etkinlikler",enabled("KEVSER_BOOK_ROOMS")],
   ["Suhuf sayfasını kaydetme",enabled("KEVSER_SUHUF")],
   ["IFTTT üzerinden aktarım",importEnabled(env)]
 ]};
}
