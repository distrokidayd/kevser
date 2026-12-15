export async function POST(){
  return Response.json({success:false,error:"Sesli kabul için profilinizdeki yayıncı başvuru formunu kullanın."},{status:410});
}
