export function previewSealsOnly(env) {
  if (env.VERCEL_ENV !== "preview") return false;
  const ref = env.KEVSER_TEST_SUPABASE_REF;
  return !/^[a-z]{20}$/.test(ref || "") || ref === "idbtkptovzwwcepoymaf" ||
    env.NEXT_PUBLIC_SUPABASE_URL !== "https://" + ref + ".supabase.co";
}

export const samples = [
  {work:"1497",lang:"grc",label:"Devlet · Eski Yunanca"},
  {work:"1497",lang:"en",label:"Devlet · İngilizce"},
  {work:"246",lang:"fa",label:"Rubailer · Farsça"}
];

export function tryCopy(copies, sample, target) {
  if (!samples.includes(sample)) return {copies,message:"Bir örnek seçin."};
  if (target && target !== sample.work) return {copies,message:"Bu mühür seçili esere ait değil. Nüsha eklenmedi."};
  if (copies.includes(sample)) return {copies,message:"Bu nüsha zaten deneme kitaplığınızda."};
  return {copies:[...copies,sample],message:sample.label + " eklendi."};
}
