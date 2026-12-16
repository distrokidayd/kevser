"use client";

import {useEffect, useRef} from "react";
import {useAuth} from "@clerk/nextjs";

export default function CatalogPreview({src, title, note}) {
  const observer = useRef(null);
  const {isLoaded,userId}=useAuth();
  const popular=src.endsWith("/populer-kitaplar/taslak");
  const frameKey=JSON.stringify([src,userId]);
  useEffect(() => () => observer.current?.disconnect(), [frameKey,isLoaded]);

  function fitPage(event) {
    observer.current?.disconnect();
    const frame = event.currentTarget;
    const body = frame.contentDocument?.body;
    if (!body) return;
    const header = body.querySelector("header");
    if (header) header.style.display = "none";
    const resize = () => {
      frame.style.height = Math.ceil(body.getBoundingClientRect().height) + "px";
    };
    resize();
    observer.current = new ResizeObserver(resize);
    observer.current.observe(body);
  }

  return <main>
    <p style={{margin:0, padding:"12px 5%", textAlign:"center", background:"#f6efdc", color:"#493914", fontSize:14}}>
      {note}
    </p>
    {!isLoaded?<p role="status">{popular?"Örnek raf yükleniyor…":"Okuma konumu yükleniyor…"}</p>:<iframe key={frameKey} src={src} title={title} onLoad={fitPage}
      style={{width:"100%", display:"block", height:"75vh", minHeight:420, border:0}} />}
  </main>;
}
