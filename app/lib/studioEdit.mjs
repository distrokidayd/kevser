// Changes already applied to the book survive cancelling the active paragraph.
export function paragraphChanged(parts,values){
 return parts.length!==values.length||parts.some((part,i)=>part.value!==values[i]);
}
export function discardParagraph(parts,values,applied,dirtyRef,ask){
 if(paragraphChanged(parts,values)&&!ask("Bu paragraftaki uygulanmamış değişiklikler silinsin mi? Kitabın diğer düzenlemeleri korunacak."))return false;
 dirtyRef.current=applied;
 return true;
}
