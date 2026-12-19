function readText(entry){
 return new Promise((resolve,reject)=>{
   let text="";
   const stream=entry.internalStream("string");
   stream.on("data",part=>{
     if(text.length+part.length>1048576){stream.pause();reject(Error());return}
     text+=part;
   }).on("error",reject).on("end",()=>resolve(text)).resume();
 });
}

async function parse(entry,root){
 const xml=await readText(entry);
 if(/<!DOCTYPE/i.test(xml))throw Error();
 const doc=new DOMParser().parseFromString(xml,"application/xml");
 if(doc.querySelector("parsererror")||doc.documentElement.localName!==root)throw Error();
 return doc.documentElement;
}

export async function slideOrder(zip){
 const presentation=await parse(zip.file("ppt/presentation.xml"),"presentation");
 const rels=await parse(zip.file("ppt/_rels/presentation.xml.rels"),"Relationships");
 const targets=new Map();
 for(const rel of rels.children){
   if(rel.localName!=="Relationship"||!rel.getAttribute("Type")?.endsWith("/slide"))continue;
   const id=rel.getAttribute("Id"),target=rel.getAttribute("Target");
   if(!id||targets.has(id)||! /^(?:\/ppt\/|\.\/)?slides\/slide\d+\.xml$/.test(target)
     ||(rel.getAttribute("TargetMode")||"Internal")!=="Internal")throw Error();
   targets.set(id,zip.file("ppt/"+target.slice(target.indexOf("slides/"))));
 }
 const list=Array.from(presentation.children).find(node=>node.localName==="sldIdLst");
 if(!list?.children.length)throw Error();
 const entries=[];
 for(const node of list.children){
   if(node.localName!=="sldId")continue;
   const key=Array.from(node.attributes).find(a=>a.localName==="id"&&a.namespaceURI?.endsWith("/relationships"));
   const entry=targets.get(key?.value);
   if(!entry)throw Error();
   entries.push(entry);
 }
 if(!entries.length)throw Error();
 return entries;
}

export async function slideBody(entry){
 const root=await parse(entry,"sld");
 return Array.from(root.getElementsByTagNameNS("*","p"),p=>
   Array.from(p.getElementsByTagNameNS("*","t"),t=>t.textContent).join("").trim()
 ).filter(Boolean).join("\n")||"Bu slaytta okunabilir metin yok.";
}
