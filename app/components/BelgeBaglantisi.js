"use client";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./secim.module.css";

const belgeler = {
  irade: {
    baslik: "Kevser Yayın Evi’nin İrade Beyanı",
    metin: "Kevser Yayın Evi ve bünyesindeki yazarlar, okurların bir eserdeki yanlışları ortaya koyan, metni açıklayan ve ona farklı bakış açıları kazandıran çalışmalarına sonraki baskılarda yer vermeyi benimser.",
    devam: "Seçim Usulü’nde yer alan ilkenin özeti. İrade Beyanı’nın tam metni hazırlanacaktır."
  },
  gelir: {
    baslik: "Gelir paylaşım modeli",
    metin: "Bir katkı sahibinin satış gelirinden pay alma dönemi, katkısını içeren baskının yayımlanmasıyla başlar. Örneğin üçüncü baskıya giren bir sesli açıklamanın sahibi, katkısını içeren baskıların satışlarından pay alır.",
    devam: "Payın hesaplanması ve ödenmesine ilişkin ayrıntılar, gelir paylaşım belgesinde ve ilgili sözleşmede açıklanacaktır."
  },
  muhur: {
    baslik: "Mühür nedir ve kitabımı nasıl eklerim?",
    metin: "Mühür, Kevser nüshanı hesabındaki kitaplığa eklemek için kullandığın koddur. Hesabına giriş yap, profilindeki Kitaplarım bölümünü aç ve nüshandaki mühür kodunu kitap ekleme alanına gir.",
    devam: "Kitap kitaplığında göründüğünde o esere katkı sunabilir, katkılara yanıt yazabilir ve dört kat oy gücünü kullanabilirsin."
  }
};

export default function BelgeBaglantisi({ belge, children }) {
  const dialog = useRef(null);
  const id = useId();
  const [host, setHost] = useState(null);
  useEffect(() => setHost(document.body), []);
  const { baslik, metin, devam } = belgeler[belge];
  return <>
    <button type="button" className={styles.belgeLink} aria-haspopup="dialog" onClick={() => dialog.current.showModal()}>{children}</button>
    {host && createPortal(<dialog ref={dialog} className={styles.belge} aria-labelledby={id} onClick={e => {
      if (e.target === dialog.current) {
        const rect = dialog.current.getBoundingClientRect();
        if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.current.close();
      }
    }}>
      <strong id={id} className={styles.belgeTitle}>{baslik}</strong>
      <span className={styles.belgeText}>{metin}</span>
      <span className={styles.belgeText}>{devam}</span>
      <button type="button" className={styles.geri} onClick={() => dialog.current.close()}>Seçim Usulü’ne dön</button>
    </dialog>, host)}
  </>;
}
