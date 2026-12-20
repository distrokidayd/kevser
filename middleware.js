import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import {hasTestProfile} from "./app/lib/previewKey.mjs";
import {blockPreviewWrite,needsTestProfile} from "./app/lib/sealPreview.mjs";

const langs = ["tr", "en", "ar", "de", "fr", "es", "ru", "fa", "ur", "zh", "id", "ms"];

export default clerkMiddleware(async (auth, req) => {
  const { pathname } = req.nextUrl;
  if(blockPreviewWrite(process.env,req.method,pathname)){
    return NextResponse.json({ok:false,success:false,error:"Ortak önizlemede kayıt değiştirilemez."},{status:409});
  }

  if(needsTestProfile(process.env,req.method,pathname,req.headers.has("x-kevser-key"))){
    const {userId}=await auth();
    try{
      if(!await hasTestProfile(process.env,userId)){
        return NextResponse.json({ok:false,success:false,error:"Önizlemede kayıt için Profil sayfasından deneme profili oluşturun."},{status:userId?403:401});
      }
    }catch{
      return NextResponse.json({ok:false,success:false,error:"Deneme profili doğrulanamadı."},{status:503});
    }
  }

  if (
    pathname.startsWith("/eserler/") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/trpc")
  ) {
    return NextResponse.next();
  }

  const profile=pathname.match(/^\/(?:@|%40)([a-z0-9_]{3,32})\/?$/i);
  if(profile){
    const target=req.nextUrl.clone();
    target.pathname="/tr/suhuf/"+profile[1].toLowerCase();
    return NextResponse.rewrite(target);
  }
  const hasLang = langs.some((lang) => pathname === `/${lang}` || pathname.startsWith(`/${lang}/`));

  if (hasLang) {
    return NextResponse.next();
  }

  const url = req.nextUrl.clone();
  url.pathname = `/tr${pathname}`;

  return NextResponse.redirect(url);
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)"
  ]
};
