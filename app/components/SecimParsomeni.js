"use client";
import { useId, useRef } from "react";
import styles from "./secim.module.css";

export default function SecimParsomeni({ label, title, linkStyle, children }) {
  const headingId = useId();
  const dialog = useRef(null);
  const paper = useRef(null);
  function open() {
    dialog.current.showModal();
    paper.current.scrollTop = 0;
  }
  return <>
    <button type="button" style={linkStyle} className={styles.trigger} onClick={open} aria-haspopup="dialog">{label}</button>
    <dialog ref={dialog} className={styles.scroll} aria-labelledby={children ? "secim-title" : headingId} onClick={event => {
      if (event.target === dialog.current) dialog.current.close();
    }}>
      <div className={styles.roll} aria-hidden="true" />
      <div className={styles.sheet}>
        <div className={styles.toolbar}><button type="button" onClick={() => dialog.current.close()}>Kapat <span aria-hidden="true">×</span></button></div>
        <div ref={paper} className={styles.paper} tabIndex={0} role="region" aria-label={label}>
          {children || <article lang="tr"><header>
            <span>KEVSER YAYIN EVİ</span>
            <h1 id={headingId}>{title}</h1>
            <div aria-hidden="true">✥</div>
          </header></article>}
        </div>
      </div>
      <div className={styles.roll} aria-hidden="true" />
    </dialog>
  </>;
}
