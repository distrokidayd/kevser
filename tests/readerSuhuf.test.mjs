import test from "node:test";
import assert from "node:assert/strict";
import {publicHandles,readerDestination,centralProfiles} from "../app/lib/readerSuhuf.mjs";
const id="00000000-0000-0000-0000-000000000001";
function mock(visible,active=true){
 return {from(table){this.table=table;return this},select(){return this},eq(){return this},
 maybeSingle(){return {data:{id,user_id:"a",books:{slug:"book"}}}},
 rpc(){this.table="entries";return this},
 in(){return {data:this.table==="entries"?[{id,user_id:"a",status:active?"active":"withdrawn"}]:
 [{member:"a",visible,handle:"kollektif"},{member:"b",visible:true,handle:"../x"},{member:"other",visible:true,handle:"abc"}]}}};
}
test("Old reader URLs only resolve to public Suhuf pages with active contributions",async()=>{
 assert.equal(await readerDestination(mock(true),id),"/@kollektif");
 assert.equal(await readerDestination(mock(false),id),null);
 assert.equal(await readerDestination(mock(true,false),id),null);
 assert.equal(await readerDestination(null,"bad"),null);
});
test("Missing or invalid profile data cannot recreate a legacy list",async()=>{
 assert.deepEqual([...(await publicHandles(mock(true),["a","b"]))],[["a","kollektif"]]);
 assert.equal((await publicHandles({},["a"])).size,0);
 assert.equal(centralProfiles({VERCEL_ENV:"preview",KEVSER_SUHUF:"enabled"}),false);
});
