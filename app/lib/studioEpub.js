import JSZip from "jszip";

const all=(root,name)=>Array.from(root.getElementsByTagNameNS("*",name));
function parse(text){
  const doc=new DOMParser().parseFromString(text,"application/xml");
  if(all(doc,"parsererror").length)throw Error("Kitabın XML yapısı okunamadı.");
  return doc;
}
function resolve(base,href){
  const u=new URL(href,"https://kitap.invalid/"+base);
  if(u.origin!=="https://kitap.invalid")throw Error("Harici EPUB bileşeni desteklenmiyor.");
  return decodeURIComponent(u.pathname.slice(1));
}
function serialize(doc,label){
  const xml=new XMLSerializer().serializeToString(doc);
  if(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/u.test(xml))
    throw Error(label+" içinde EPUB için geçersiz bir karakter var. Metni düzeltip tekrar deneyin.");
  try{parse(xml)}catch{throw Error(label+" kaydedilemedi. XML yapısını kontrol edin.")}
  return xml;
}
async function readCover(zip,path,metadata,items){
  const legacy=all(metadata,"meta").find(n=>n.getAttribute("name")==="cover")?.getAttribute("content");
  const item=Array.from(items.values()).find(n=>(n.getAttribute("properties")||"").split(/\s+/).includes("cover-image"))||(legacy&&items.get(legacy));
  if(!item)return null;
  const type=item.getAttribute("media-type"),href=item.getAttribute("href")?.trim();
  if(!/^image\/(png|jpeg|webp|gif)$/.test(type)||!href||/^[a-z][\w+.-]*:|^\/\/|\\/i.test(href))return null;
  const entry=zip.file(resolve(path,href));
  if(!entry||entry.dir)return null;
  return new Promise(done=>{
    const stream=entry.internalStream("uint8array"),parts=[];
    let size=0;
    stream.on("data",bytes=>{
      size+=bytes.length;
      if(size>8*1024*1024){stream.pause();done(null);return}
      parts.push(bytes);
    }).on("error",()=>done(null)).on("end",()=>done(size?new Blob(parts,{type}):null)).resume();
  });
}
export async function openEpub(file){
  const zip=await JSZip.loadAsync(file);
  async function xml(path){
    const item=zip.file(path);
    if(!item||item.dir)throw Error("EPUB bileşeni eksik: "+path);
    return parse(await item.async("string"));
  }
  const container=await xml("META-INF/container.xml");
  const path=all(container,"rootfile")[0]?.getAttribute("full-path");
  if(!path)throw Error("EPUB paket dizini bulunamadı.");
  const pkg=await xml(path);
  const metadata=all(pkg,"metadata")[0];
  const title=all(metadata,"title")[0];
  if(!title)throw Error("Kitap adı bulunamadı.");
  const items=new Map(all(pkg,"item").map(n=>[n.getAttribute("id"),n]));
  const nav=Array.from(items.values()).find(n=>(n.getAttribute("properties")||"").split(/\s+/).includes("nav"));
  const ncx=items.get(all(pkg,"spine")[0]?.getAttribute("toc"));
  const labels=new Map(),anchors=new Map();
  let tocWarning=false;
  for(const candidate of [nav,ncx]){
    if(!candidate)continue;
    let tocPath,toc;
    try{
      tocPath=resolve(path,candidate.getAttribute("href"));
      toc=await xml(tocPath);
    }catch{tocWarning=true;continue}
    const navs=all(toc,"nav");
    const contents=navs.find(n=>(n.getAttributeNS("http://www.idpf.org/2007/ops","type")||"").split(/\s+/).includes("toc")||n.getAttribute("role")==="doc-toc");
    const links=candidate===nav?all(contents||navs[0]||toc,"a").map(a=>[a.getAttribute("href"),a.textContent]):all(toc,"navPoint").map(n=>[all(n,"content")[0]?.getAttribute("src"),all(n,"text")[0]?.textContent]);
    for(const [href,label] of links){
      if(!href||!label?.trim()||/^(?:[a-z][\w+.-]*:|\/\/)/i.test(href.trim()))continue;
      try{
        const key=resolve(tocPath,href),id=decodeURIComponent(href.split("#")[1]||"");
        if(!labels.has(key))labels.set(key,label.trim());
        if(!id)continue;
        if(!anchors.has(key))anchors.set(key,new Map());
        if(!anchors.get(key).has(id))anchors.get(key).set(id,label.trim());
      }catch{ /* A malformed optional link must not block editing. */ }
    }
    if(labels.size)break;
    tocWarning=true;
  }
  const chapters=[];
  for(const ref of all(pkg,"itemref")){
    const item=items.get(ref.getAttribute("idref"));
    if(item?.getAttribute("media-type")!=="application/xhtml+xml")continue;
    const name=resolve(path,item.getAttribute("href"));
    chapters.push({name,label:labels.get(name)||"Bölüm "+(chapters.length+1)});
  }
  if(!chapters.length)throw Error("Düzenlenebilir XHTML bölümü bulunamadı.");
  const docs=new Map(),changed=new Set();
  return {
    title:title.textContent, tocWarning, chapters, filename:file.name||"Kevser.epub",
    cover:()=>readCover(zip,path,metadata,items).catch(()=>null),
    async chapter(index){
      const {name}=chapters[index];let doc=docs.get(name);
      if(!doc){doc=await xml(name);docs.set(name,doc)}
      const body=all(doc,"body")[0];
      if(!body)return [];
      const walker=doc.createTreeWalker(body,NodeFilter.SHOW_TEXT);
      const blocks=[],positions=new Map();
      for(const [id,label] of anchors.get(name)||[]){
        const element=doc.getElementById(id);
        if(!element||!body.contains(element))continue;
        const first=doc.createTreeWalker(body,NodeFilter.SHOW_TEXT);
        first.currentNode=element;
        let text;
        while((text=first.nextNode())){
          if(!text.textContent.trim()||text.parentElement?.closest("script, style, svg, math"))continue;
          if(!positions.has(text))positions.set(text,[]);
          positions.get(text).push(label);
          break;
        }
      }
      let node;let previous;
      while((node=walker.nextNode())){
        if(!node.textContent.trim()||node.parentElement?.closest("script, style, svg, math"))continue;
        const parent=node.parentElement?.closest("p, pre, blockquote, li, td, th, figcaption, h1, h2, h3, h4, h5, h6, div")||node.parentElement;
        if(previous!==parent){blocks.push({heading:/^h[1-6]$/.test(parent?.localName),parts:[]});previous=parent}
        if(positions.has(node)){
          const block=blocks.at(-1);
          block.links=[...(block.links||[]),...positions.get(node)];
        }
        const target=node;
        blocks.at(-1).parts.push({value:target.nodeValue,set(value){target.nodeValue=value;this.value=value;changed.add(name)}});
      }
      return blocks;
    },
    async output(newTitle){
      if(!newTitle.trim())throw Error("Kitap adı boş olamaz.");
      title.textContent=newTitle.trim();
      const modified=all(metadata,"meta").find(n=>n.getAttribute("property")==="dcterms:modified");
      if(modified)modified.textContent=new Date().toISOString().replace(/\.\d{3}Z$/,"Z");
      const next=new JSZip();
      next.file("mimetype","application/epub+zip",{compression:"STORE"});
      for(const [name,entry] of Object.entries(zip.files)){
        if(entry.dir||name==="mimetype")continue;
        const bytes=name===path?serialize(pkg,"Kitap adı"):changed.has(name)?serialize(docs.get(name),chapters.find(c=>c.name===name).label):await entry.async("uint8array");
        next.file(name,bytes,{createFolders:false});
      }
      return next.generateAsync({type:"blob",mimeType:"application/epub+zip",compression:"DEFLATE"});
    }
  };
}
