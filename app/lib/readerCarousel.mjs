const size=3;

// Store both bounds. When moving backwards from the first trio, the last
// trio starts at total-3, which need not be a multiple of three.
export function cardWindow(total,edition,from=0,end=from+size){
 if(from<0||from>=total){from=0;end=size}
 return {total,edition,from,end:Math.min(total,end)};
}
export function currentWindow(state,total,edition){
 return state?.total===total&&state.edition===edition?state:cardWindow(total,edition);
}
export function shiftCards(state,direction){
 const {total,edition,from,end}=state;
 if(total<=size||!direction)return state;
 if(direction>0)return cardWindow(total,edition,end===total?0:end);
 const stop=from||total;
 return cardWindow(total,edition,Math.max(0,stop-size),stop);
}
export function swipeDirection(start,end){
 if(!start||!end||start.identifier!==end.identifier)return 0;
 const x=end.clientX-start.clientX,y=end.clientY-start.clientY;
 return Math.abs(x)>Math.max(45,1.4*Math.abs(y))?(x<0?1:-1):0;
}
