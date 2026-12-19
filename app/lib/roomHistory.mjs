export function eventPosition(panel,button,cursors){
 return {id:button.dataset.event,cursors:[...cursors],top:panel.scrollTop,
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
