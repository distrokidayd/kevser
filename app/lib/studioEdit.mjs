// Changes already applied to the book survive cancelling the active paragraph.
export function paragraphChanged(parts,values){
 return parts.length!==values.length||parts.some((part,i)=>part.value!==values[i]);
}
export function discardParagraph(parts,values,applied,dirtyRef,ask){
 if(paragraphChanged(parts,values)&&!ask("Bu paragraftaki uygulanmamış değişiklikler silinsin mi? Kitabın diğer düzenlemeleri korunacak."))return false;
 dirtyRef.current=applied;
 return true;
}

// A title edit is independent of the paragraph currently being edited.
export function hasStudioChanges(savedTitle,title,applied,parts=null,values=[]){
 return applied || savedTitle.trim()!==title.trim() || (parts!==null && paragraphChanged(parts,values));
}
