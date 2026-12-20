export function replyKey(member,main,root){
 if(!member||!main)return null;
 return JSON.stringify(["kevser.reply.v1",member,main,root??null]);
}
export function replySnapshot(key,draft){
 if(!key)throw Error("missing member");
 const {text,title,summary,language}=draft;
 return JSON.stringify({key,text,title,summary,language});
}
export function saveReply(store,key,draft){
 const raw=replySnapshot(key,draft);
 store.setItem(key,raw);
 return raw;
}
export function readReply(store,key,languages){
 if(!key)return null;
 const raw=store.getItem(key);
 if(!raw)return null;
 const saved=JSON.parse(raw);
 if(saved?.key!==key||typeof saved.text!=="string"||
   typeof saved.title!=="string"||saved.title.length>60||
   typeof saved.summary!=="string"||saved.summary.length>140||
   typeof saved.language!=="string"||!Object.hasOwn(languages,saved.language))throw Error("invalid backup");
 return {text:saved.text,title:saved.title,summary:saved.summary,language:saved.language};
}
export function forgetReply(store,key,expected){
 if(!key||!expected||store.getItem(key)!==expected)return false;
 store.removeItem(key);
 return true;
}

export function replyMetadata(drafts,mode){
 return drafts[mode]??{title:"",summary:"",language:""};
}
export function editReplyMetadata(drafts,mode,change){
 const previous=replyMetadata(drafts,mode);
 const next=typeof change==="function"?change(previous):change;
 return {...drafts,[mode]:next};
}

export function checkedReply(signal,response,result){
 if(signal.aborted)return null;
 if(!response.ok||result?.ok!==true||typeof result.thread_id!=="string"||!result.thread_id.trim())
   return {ok:false,error:result?.error||"Kayıt doğrulanamadı. Yanıtları kontrol edin."};
 return result;
}

// One pending attempt per tab in this member's reply form. Files stay in memory.
export function replyAttempts(){
 const last=new Map();
 return {
   id(mode,content,{title,summary},language){
     const previous=last.get(mode);
     if(previous&&previous.content===content&&previous.title===title&&
        previous.summary===summary&&previous.language===language)return previous.id;
     const id=crypto.randomUUID();
     last.set(mode,{id,content,title,summary,language});
     return id;
   },
   confirmed(mode){last.delete(mode)}
 };
}
