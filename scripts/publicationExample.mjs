// K09 offline fixture. No network, indexing or publication.
import {firstTranslationExample} from "./firstTranslationDraft.mjs";

export function publicationExample(){
 const {publisherId,workId,translationId,editionId,targetLanguage:language}=firstTranslationExample().target;
 return {publicationId:"yayin-en-01",publisherId,workId,translationId,editionId,language,
   status:"published",rightsActive:true,canonicalUrl:"https://example.invalid/tr/books/ornek/suda-kalan-gok/en"};
}

// Resolve against a fresh site snapshot, never the URL supplied by an event.
export function samplePublicAddress(event,current){
 const expected=publicationExample();
 if(!current||current.status!=="published"||current.rightsActive!==true||
    event?.status!=="published"||event.rightsActive!==true||
    current.canonicalUrl!==expected.canonicalUrl)return null;
 for(const key of ["publicationId","publisherId","workId","translationId","editionId","language"]){
  if(current[key]!==expected[key]||event[key]!==current[key])return null;
 }
 return current.canonicalUrl;
}
