import test from "node:test";
import assert from "node:assert/strict";
import {profileScore} from "../app/lib/profileScore.mjs";

const ref="a".repeat(20);
const env={VERCEL_ENV:"preview",KEVSER_TEST_SUPABASE_REF:ref,NEXT_PUBLIC_SUPABASE_URL:"https://"+ref+".supabase.co"};
test("Profile score rejects guests and non-isolated connections before opening DB",async()=>{
  let calls=0;
  const connect=()=>{calls++};
  assert.equal((await profileScore(null,env,connect)).status,401);
  for(const patch of [{VERCEL_ENV:"production"},{KEVSER_TEST_SUPABASE_REF:""}])
    assert.equal((await profileScore("me",{...env,...patch},connect)).status,403);
  assert.equal(calls,0);
});
test("Profile uses the book room score for the signed in member, including zero and negative totals",async()=>{
  for(const [data,remaining] of [[-5,405],[0,400],[399,1],[400,0],[900,0]]){
    let args;
    const result=await profileScore("me",env,()=>({rpc:(...a)=>{args=a;return {data}}}));
    assert.deepEqual(args,["reader_profile_score",{p_member:"me"}]);
    assert.deepEqual(result,{status:200,score:data,goal:400,remaining});
  }
});
test("Missing scores are never presented as zero",async()=>{
  for(const response of [{data:null},{error:true,data:0},{data:"400"}])
    assert.deepEqual(await profileScore("me",env,()=>({rpc:()=>response})),{status:503});
});
