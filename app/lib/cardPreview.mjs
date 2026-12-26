// Bound the card only. The reading view always uses the complete contribution.
function excerpt(value){
 const part=Array.from(value.slice(0,900));
 if(part.length<=420)return value;
 const head=part.slice(0,420).join("");
 const boundary=head.lastIndexOf(" ");
 return (boundary>350?head.slice(0,boundary):head).trimEnd()+"…";
}
export function cardPreview(row,translatedBody=null){
 // Only the body has a verified translation. Keep authored titles and omit untranslated summaries.
 if(typeof translatedBody==="string"&&translatedBody.trim())row={...row,content:translatedBody,summary:null};
 const text=(row.content||"").trim();
 const title=row.title?.trim();
 const summary=row.summary?.trim();
 if(title)return {heading:title,copy:excerpt(summary||text)};
 const line=text.slice(0,130).split(/[\r\n]/,1)[0].trimEnd();
 let heading=line;
 if(Array.from(line).length>60){
   const prefix=Array.from(line).slice(0,61).join("");
   const end=Math.max(prefix.lastIndexOf(" "),prefix.lastIndexOf("\t"));
   heading=end>0?prefix.slice(0,end).trimEnd():"";
 }
 const rest=text.slice(heading.length).trimStart();
 return {heading:heading||row.category||({audio:"Ses",image:"Görsel",video:"Görüntü aktarımı"})[row.type]||"Okur katkısı",
   copy:excerpt(summary||rest)};
}

export function writtenCardPreview({p_title,p_content,p_summary,p_category}){
 return {...cardPreview({title:p_title,content:p_content,summary:p_summary}),kind:p_category};
}
