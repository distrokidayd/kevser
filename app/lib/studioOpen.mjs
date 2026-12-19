// Prepare everything before asking to replace the open manuscript.
export async function prepareStudioBook({source,open,editionFor,isCurrent,isDirty,confirmSwitch}){
 const {file,meta}=await source();
 if(!isCurrent())return null;
 const edition=meta?.edition||editionFor();
 const book=await open(file);
 if(!isCurrent())return null;
 const chapter=Math.min(meta?.chapter||0,book.chapters.length-1);
 const blocks=await book.chapter(chapter);
 if(!isCurrent())return null;
 const page=Math.min(meta?.page||0,Math.max(0,Math.ceil(blocks.length/24)-1));
 if(isDirty()&&!confirmSwitch(book.title))return null;
 return {book,chapter,blocks,page,edition,version:meta?.version};
}
