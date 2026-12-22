import {editionTranslator} from "./discussionShelf.mjs";
import {validAnchor} from "./readerLinks.mjs";

// Group only by confirmed account identity. A pen name may differ from the profile.
export function readerPeople({person,name,source,author,edition,credits}){
 const people=new Map();
 function add(role,label,display,credit){
   const member=credit?.member||null;
   const key=member?"member:"+member:"role:"+role;
   const row=people.get(key)||{key,member,labels:[],source:null,booksBy:null};
   row.labels.push({role,label,display});
   if(member&&!row.source&&validAnchor(credit.source))row.source=credit.source;
   if(member&&credit.handle!==undefined){
     row.handle=credit.handle;
     row.source=null;
   }
   if(role==="author")row.booksBy=display;
   people.set(key,row);
 }
 if(person&&person!=="Siz")add("contributor","Katkı yazarı",name||"Kevser okuru",{member:person,source});
 if(author)add("author","Kitabın yazarı",author,credits?.author);
 const translator=editionTranslator(edition);
 if(translator)add("translator","İngilizce baskının çevirmeni",translator,credits?.translator);
 return [...people.values()];
}
