import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const script=readFileSync(new URL("../design/popular.html",import.meta.url),"utf8").split("<script>")[1].split("</script>")[0];
function open(storage){
  class Element{
    style={setProperty(){}};
    value="";selectedIndex=0;children=[];nodes=new Map();
    append(...items){this.children.push(...items)}
    replaceChildren(){this.children=[];this.textContent=""}
    querySelector(key){if(!this.nodes.has(key))this.nodes.set(key,new Element());return this.nodes.get(key)}
    querySelectorAll(key){return [this.querySelector(key+1),this.querySelector(key+2)]}
    getElementById(id){return this.querySelector("#"+id)}
    createElement(){return new Element()}
    showModal(){this.open=true}
    close(){this.open=false}
    setAttribute(){}before(){}focus(){}scrollIntoView(){}
  }
  const document=new Element();
  runInNewContext(script,{document,Option:Element,sessionStorage:storage});
  return key=>document.querySelector(key);
}
test("Ücretsiz kitap ve bekleyenler ayrılır, tanıtımdan ekleme ve çıkarma toplamı günceller",()=>{
  let saved=null;
  const storage={getItem:()=>saved,setItem:(_,value)=>{saved=value}};
  let get=open(storage);
  const actions=index=>get("section").children[index].querySelectorAll("button");
  actions(1)[0].onclick();
  assert.equal(get("#owned").children.length,1);
  assert.equal(get("#total").textContent,"");
  actions(0)[1].onclick();
  assert.equal(get("dialog").open,true);
  get("#choose").onclick();
  assert.equal(get("dialog").open,false);
  assert.equal(actions(0)[0].disabled,true);
  actions(2)[0].onclick();
  assert.equal(get("#total").textContent,"Örnek toplam · 155 ₺");
  get=open(storage);
  assert.equal(get("#pending").children.length,2);
  get("#pending").children[0].children[2].onclick();
  assert.equal(get("#total").textContent,"Örnek toplam · 65 ₺");
  assert.equal(actions(0)[0].disabled,false);
  assert.equal(get("#owned").children.length,1);
});
test("Depolama kapalıysa açık sayfa çalışır ve okuru bilgilendirir",()=>{
  const get=open({});
  get("section").children[0].querySelectorAll("button")[0].onclick();
  assert.match(get("#notice").textContent,/yenilenince/);
  assert.equal(get("#pending").children.length,1);
});
