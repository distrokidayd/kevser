// Changing the panel size must not reset unsent messages, answers or photos.
export function roomScope({userId,sessionId,bookSlug,sample}){
 return JSON.stringify([userId,sessionId,bookSlug,!!sample]);
}

export function eventPosition(panel,button,cursors,first){
 return {id:button.dataset.event,first,cursors:[...cursors],top:panel.scrollTop,
   offset:button.getBoundingClientRect().top-panel.getBoundingClientRect().top};
}

export function restoreEvent(panel,position){
 const button=Array.from(panel.querySelectorAll("button[data-event]")).find(b=>b.dataset.event===position.id);
 if(!button){panel.scrollTop=position.top;return}
 const current=button.getBoundingClientRect().top-panel.getBoundingClientRect().top;
 const offset=Math.max(0,Math.min(position.offset,panel.clientHeight-button.offsetHeight));
 panel.scrollTop+=current-offset;
 return button;
}


// In-memory only. Paging through older posts must not split a draft.
export function roomDraftKey(member,book,kind,event){
 return JSON.stringify([member,book,kind,kind==="answer"?event:null]);
}
export function updateRoomDraft(previous,key,patch){
 const next=new Map(previous);
 const draft={...previous.get(key),...patch};
 if(!patch||!Object.values(draft).some(Boolean))next.delete(key);
 else next.set(key,draft);
 return next;
}

// Pages are newest first. An exclusive cursor just above the former first
// post keeps the full reading window, including the last message on screen.
export function readingCursor(first,items,scrollTop){
 if(!first||scrollTop<=0)return null;
 const at=items.findIndex(item=>item.id===first);
 return at>0?items[at-1].id:null;
}

// Keep only public event content while the user reads its replies.
export function eventContext({id,title,body,has_image,starts_at,venue,link}){
 return {id,title,body,has_image,starts_at,venue,link};
}
export function answerLabel(drafts,member,book,item){
 const saved=member&&drafts.has(roomDraftKey(member,book,"answer",item.id));
 return item.replies+" yanıt"+(saved?" · Taslağa dön":"")+" →";
}

export function readingWindow(first,page,scrollTop){
 if(!first||!(scrollTop>0))return null;
 const before=readingCursor(first,page.items,scrollTop);
 if(before)return {before};
 if(page.more&&!page.items.some(item=>item.id===first))return {anchor:first};
 return null;
}

export function roomBookmark(panel,query){
 if(!panel||panel.scrollTop<=0)return null;
 const posts=Array.from(panel.querySelectorAll("article[data-post]"));
 const top=panel.getBoundingClientRect().top;
 const edge=panel.querySelector("header")?.getBoundingClientRect().bottom??top;
 const post=posts.find(row=>row.getBoundingClientRect().bottom>edge);
 if(!post)return null;
 return {query,first:posts[0].dataset.post,id:post.dataset.post,
   top:panel.scrollTop,offset:post.getBoundingClientRect().top-top};
}

export function restoreRoomPost(panel,position){
 const post=Array.from(panel.querySelectorAll("article[data-post]")).find(row=>row.dataset.post===position.id);
 if(!post){panel.scrollTop=position.top;return}
 const offset=post.getBoundingClientRect().top-panel.getBoundingClientRect().top;
 panel.scrollTop+=offset-position.offset;
 return post;
}

export function eventPreview(draft,instant){
 const text=key=>typeof draft[key]==="string"?draft[key].trim():"";
 const link=text("link");
 let destination="";
 if(/^https:\/\/\S+$/.test(link)){
   try{
     const url=new URL(link);
     if(!url.username&&!url.password)destination=url.host;
   }catch{}
 }
 return {title:text("title"),body:text("body"),venue:text("venue"),starts_at:instant||null,
   destination,invalidLink:!!link&&!destination};
}

export function returningWindow(position,page){
 if(!position||position.cursors.length)return null;
 // Keep the previous page intact even when the selected button was its last row.
 return readingWindow(position.first,page,1);
}
