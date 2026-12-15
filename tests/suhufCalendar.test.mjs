import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const html=readFileSync(new URL("../design/suhuf.html",import.meta.url),"utf8");
function open(storage={}){
  class Element{
    children=[];
    append(child){this.children.push(child)}
    replaceChildren(){this.children=[]}
    addEventListener(name,fn){this[name]=fn}
    setAttribute(name,value){this[name]=value}
  }
  const nodes={},nav=[new Element(),new Element()];
  const el=id=>nodes[id]??=new Element();
  const document={getElementById:el,querySelector:el,querySelectorAll:()=>nav,
    createElement:()=>new Element(),addEventListener:(name,fn)=>{nodes[name]=fn}};
  const state=runInNewContext(html.split("<script>")[1].split("</script>")[0]+
    ";({current:()=>[volume,day,page].join('-'),move,sequences,localBooks})",{document,localStorage:storage});
  return {...state,nav,el};
}
test("29 Ocak'ta sayfa sırası ve dokunmatik geri dönüş",()=>{
  const {el,current}=open();
  for(const expected of ["0-29-2","0-29-3","0-30-1"]){
    el("next").onclick();assert.equal(current(),expected);
  }
  el("pages").touchstart({touches:[{clientX:10,clientY:12}]});
  el("pages").touchend({changedTouches:[{clientX:90,clientY:16}]});
  assert.equal(current(),"0-29-3");
});
test("Her ciltte son seçim korunur",()=>{
  let saved=null;
  const storage={setItem:(_,s)=>{saved=s},getItem:()=>saved};
  const a=open(storage);a.move(1);a.nav[1].onclick();a.move(1);
  const b=open(storage);assert.equal(b.current(),"1-2-2");
  b.nav[0].onclick();assert.equal(b.current(),"0-29-2");
});
test("64 sayfa boş günleri atlayarak iki yönde gezilir, web kopyasında yerel adres yoktur",()=>{
  const {sequences,move,current,nav,localBooks}=open();
  assert.equal(localBooks,null);assert.equal(sequences.flat().length,64);
  sequences.forEach((list,i)=>{
    nav[i].onclick();
    for(let j=0;j<list.length;j++)move(-1);
    for(const p of list){assert.equal(current(),[i,p.day,p.page].join("-"));move(1)}
    for(const p of [...list].reverse()){assert.equal(current(),[i,p.day,p.page].join("-"));move(-1)}
  });
});
