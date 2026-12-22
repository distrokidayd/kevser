export async function POST(){
  return Response.json({success:false,error:"Ödeme henüz açılmadı. Baskı seçmek için mağazayı kullanın."},{status:410});
}
