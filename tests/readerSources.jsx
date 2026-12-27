import SuhufSources from "../app/components/SuhufSources.js";
export async function checkSources({root,until,check,q}){
 let calls=0;
 window.fetch=()=>{calls++;throw Error("offline")};
 function render(visible=true,tabs=["posts","youtube","x","facebook","reddit"]){
  root.render(<SuhufSources offline userId="tester" sessionId="fake" page={{visible,tabs,items:[],hidden:[]}}/>);
 }
 render();
 await until(()=>q("main summary")?.textContent.includes("IFTTT"),"source settings");
 q("main summary").click();
 const status=()=>q("main [role=status]")?.innerText||"";
 const choose=(i,value)=>{
  const control=document.querySelectorAll("main select")[i];
  control.value=value;control.dispatchEvent(new Event("change",{bubbles:true}));
 };
 for(const [network,name] of Object.entries({youtube:"YouTube",reddit:"Reddit",facebook:"Facebook",x:"X"})){
  choose(0,network);
  await until(()=>document.querySelectorAll("main select")[0].value===network,"network");
  choose(1,"only");
  await until(()=>status().includes(name+" sekmesi")&&!status().includes("ana akışı"),"only "+name);
  choose(1,"both");
  await until(()=>status().includes(name+" sekmesi")&&status().includes("ana akışı"),"both "+name);
  choose(1,"draft");
  await until(()=>status().includes("Taslaklarınıza"),"draft "+name);
 }
 choose(1,"both");
 await until(()=>status().includes("ana akışı"),"public");
 q("main input[type=checkbox]").click();
 await until(()=>status().includes("Taslaklarınıza"),"non-public");
 q("main input[type=checkbox]").click();
 await until(()=>status().includes("ana akışı"),"public again");
 render(true,["posts"]);
 await until(()=>status().includes("gösterilmez"),"hidden source");
 render(true,["x"]);
 await until(()=>status().includes("X sekmesi")&&!status().includes("ana akışı"),"hidden feed");
 render(false);
 await until(()=>status().includes("gösterilmez"),"hidden page");
 check(calls===0,"external request");
}
