import test from "node:test";
import assert from "node:assert/strict";
import {pageInput} from "../app/lib/suhuf.mjs";
test("Only safe appearance options pass. Asset keys cannot be supplied by the client",()=>{
 const base={handle:"name",name:"Okur",bio:"",visible:true,two:true,theme:"night",revision:0,tabs:["posts"],hidden:[]};
 const result=pageInput({...base,font:"sans",motion:true,tint:"#cc7700",avatar:"other-id"});
 assert.equal(result.avatar,undefined);
 assert.equal(result.tint,"#cc7700");
 assert.equal(result.motion,true);
 for(const opt of [{motion:"true"},{font:"url(x)"},{tint:"red;"}])assert.equal(pageInput({...base,...opt}),null);
});
