export function previewSealsOnly(env) {
  if (env.VERCEL_ENV !== "preview") return false;
  const ref = env.KEVSER_TEST_SUPABASE_REF;
  return !/^[a-z]{20}$/.test(ref || "") || ref === "idbtkptovzwwcepoymaf" ||
    env.NEXT_PUBLIC_SUPABASE_URL !== "https://" + ref + ".supabase.co";
}

const readPosts=new Set(["get-contributions","get-discussions","get-contribution-translation","check-user-book"]);
export function blockPreviewWrite(env,method,path){
  if(!path.startsWith("/api/")||["GET","HEAD","OPTIONS"].includes(method))return false;
  return previewSealsOnly(env)&&!(method==="POST"&&readPosts.has(path.slice(5)));
}

export const samples = [
  {work:"1497",lang:"grc",label:"Devlet · Eski Yunanca"},
  {work:"1497",lang:"en",label:"Devlet · İngilizce"},
  {work:"246",lang:"fa",label:"Rubailer · Farsça"}
];

// Only public sample identifiers travel between the two demos.
export function sampleKey(copy) { return copy.work+"-"+copy.lang; }
export function trialUrl(copies) {
  return "/tr/oy-denemesi?ornek="+samples.filter(copy=>copies.includes(copy)).map(sampleKey).join(",");
}
export function trialCopies(value) {
  const keys = new Set(typeof value==="string"?value.split(","):[]);
  return samples.filter(copy=>keys.has(sampleKey(copy)));
}
export function trialWeight(copies,work) {
  const count=samples.filter(copy=>copy.work===work && copies.includes(copy)).length;
  return {count,factor:count?4:1};
}

export function tryCopy(copies, sample, target) {
  if (!samples.includes(sample)) return {copies,message:"Bir örnek seçin."};
  if (target && target !== sample.work) return {copies,message:"Bu mühür seçili esere ait değil. Nüsha eklenmedi."};
  if (copies.includes(sample)) return {copies,message:"Bu nüsha zaten deneme kitaplığınızda."};
  return {copies:[...copies,sample],message:sample.label + " eklendi."};
}

export function needsTestProfile(env,method,path,webhook){
 if(env.VERCEL_ENV!=="preview"||previewSealsOnly(env)||!path.startsWith("/api/"))return false;
 if(["GET","HEAD","OPTIONS"].includes(method))return false;
 if(method==="POST"&&(readPosts.has(path.slice(5))||path==="/api/create-profile"||
   (path==="/api/suhuf-import"&&webhook)))return false;
 return true;
}

export const replyMediaEnabled=env=>env.VERCEL_ENV==="preview"&&env.KEVSER_REPLY_MEDIA==="enabled"&&!previewSealsOnly(env);

export function catalogAccess(env,session,headers){
 const {userId,sessionId}=session;
 return env.VERCEL_ENV==="preview"&&env.KEVSER_TEST_SUPABASE_REF==="bkrywohaiusdzdiljadp"&&
   !previewSealsOnly(env)&&!!userId&&userId===env.ADMIN_USER_ID&&!!sessionId&&
   headers.get("x-kevser-session")===sessionId&&headers.get("x-kevser-member")===userId;
}
