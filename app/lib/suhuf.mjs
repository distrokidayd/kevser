import {networks} from "./suhufSources.mjs";
export const tabs={posts:"Suhuf",comments:"Katkılar",answers:"Yanıtlar",printed:"Baskıya Girenler",translations:"Çeviriler",events:"Etkinlikler",books:"Kitaplığım",works:"Eserlerim",...networks};
export function pageInput(d){
 if(typeof d?.handle!=="string"||!/^[a-z0-9_]{3,32}$/.test(d.handle)||
 typeof d.name!=="string"||!d.name.trim()||d.name.length>80||
 typeof d.bio!=="string"||d.bio.length>500||
 typeof d.visible!=="boolean"||typeof d.two!=="boolean"||
 !["paper","night","rose"].includes(d.theme)||!Number.isSafeInteger(d.revision)||d.revision<0||
 !Array.isArray(d.tabs)||!d.tabs.every(t=>typeof t==="string"&&Object.hasOwn(tabs,t))||
 new Set(d.tabs).size!==d.tabs.length||!Array.isArray(d.hidden)||
 !d.hidden.every(key=>typeof key==="string"&&/^[a-z]-[a-f0-9-]{36}$/.test(key)))return null;
 const {font="serif",motion=false,tint=null}=d;
 if(!["serif","sans","mono"].includes(font)||typeof motion!=="boolean"||
   (tint!==null&&(typeof tint!=="string"||!/^#[0-9a-f]{6}$/i.test(tint))))return null;
 return {font,motion,tint,handle:d.handle,display_name:d.name.trim(),bio:d.bio,visible:d.visible,two_columns:d.two,theme:d.theme,tabs:d.tabs,hidden:[...new Set(d.hidden)],revision:d.revision+1};
}
export function shiftTab(list,t,n){
 const i=list.indexOf(t);
 if(i<0||i+n<0||i+n>=list.length)return list;
 const copy=list.slice();
 copy.splice(i,1);copy.splice(i+n,0,t);
 return copy;
}
