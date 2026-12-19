import {previewSealsOnly} from "./sealPreview.mjs";
import {importEnabled} from "./suhufInbound.mjs";
import {replyMediaEnabled} from "./replyMedia.mjs";

export function guide(env){
 if(env.VERCEL_ENV!=="preview")return null;
 const isolated=!previewSealsOnly(env);
 const enabled=key=>isolated&&env[key]==="enabled";
 return {isolated,features:[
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
