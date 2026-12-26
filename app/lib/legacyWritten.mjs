import {languageNames} from "./languageNames.mjs";
import {contributionText} from "./passageDraft.mjs";
import {saveWritten} from "./writtenDrafts.mjs";

export function passageToWritten(edition,{kind,text,passage,readingLanguage}){
 if(passage&&passage.edition!==edition)throw Error("Alıntı bu baskıya ait değil.");
 if(!text.trim()&&!passage?.quote?.trim())throw Error("Önce bir yazı veya alıntı ekleyin.");
 const custom=kind==="Makale";
 const draft={
   kind:custom?"Diğer":kind,otherKind:custom?kind:"",title:"",summary:"",
   language:Object.values(languageNames).includes(readingLanguage)?readingLanguage:"Türkçe",
   body:contributionText(passage,kind,text),
   scope:passage?"other":"all",section:passage?passage.section:"",
   ranges:[],links:[]
 };
 if(draft.section.length>20)draft.section=passage.section.slice(0,20).replace(/[\uD800-\uDBFF]$/,"");
 return draft;
}

export function copyToWritten(storage,member,edition,entry){
 return saveWritten(storage,member,edition,passageToWritten(edition,entry),[]);
}
