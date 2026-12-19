import {previewSealsOnly} from "./sealPreview.mjs";

export async function profileScore(userId, env, connect) {
  if (!userId) return {status:401};
  if (env.VERCEL_ENV !== "preview" || previewSealsOnly(env)) return {status:403};
  try {
    const {data,error}=await connect().rpc("reader_profile_score",{p_member:userId});
    if (error || !Number.isSafeInteger(data)) return {status:503};
    const goal=400;
    return {status:200,score:data,goal,remaining:Math.max(0,goal-data)};
  } catch {
    return {status:503};
  }
}
