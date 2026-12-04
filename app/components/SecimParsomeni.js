"use client";
import { useRef } from "react";
import SecimMetni from "./SecimMetni";
import styles from "./secim.module.css";

export default function SecimParsomeni({ linkStyle }) {
  const dialog = useRef(null);
  const paper = useRef(null);
  function open() {
    dialog.current.showModal();
    paper.current.scrollTop = 0;
  }
  return <>
    <button type="button" style={linkStyle} className={styles.trigger} onClick={open} aria-haspopup="dialog">Seçim Usulümüz</button>
    <dialog ref={dialog} className={styles.scroll} aria-labelledby="secim-title" onClick={event => {
      if (event.target === dialog.current) dialog.current.close();
    }}>
      <div className={styles.roll} aria-hidden="true" />
      <div className={styles.sheet}>
        <div className={styles.toolbar}><button type="button" onClick={() => dialog.current.close()}>Kapat <span aria-hidden="true">×</span></button></div>
        <div ref={paper} className={styles.paper} tabIndex={0} role="region" aria-label="Seçim Usulü metni"><SecimMetni /></div>
      </div>
      <div className={styles.roll} aria-hidden="true" />
    </dialog>
  </>;
}
