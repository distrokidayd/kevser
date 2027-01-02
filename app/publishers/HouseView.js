import {themes} from "../lib/house.mjs";
import {languageNames} from "../lib/languageNames.mjs";
import s from "./house.module.css";
export default function HouseView({house:h,lang}){
 const base="/"+lang+"/publishers/"+h.id;
 return <div style={{"--tone":themes[h.theme]}}>
 <header className={s.banner}><small>KEVSER　 /　 YAYINEVLERİ</small>
 <h1>{h.name||"Yayınevi adı"}</h1>
 {h.about&&<p style={{whiteSpace:"pre-wrap"}}>{h.about}</p>}
 {h.id&&<a href={"/"+lang+"/books?yayinevi="+h.id}>Okur Alanı →</a>}</header>
 <h2>Kitaplar <small>· {h.books.length}</small></h2>
 <div className={s.shelf}>{h.books.map(b=><a className={s.book} key={b.id} href={h.id?base+"/"+b.id:undefined}>
 <small>{b.genre}　{languageNames[b.language]||b.language}</small><h3>{b.title||"Eser adı"}</h3>
 <span>{b.author}</span>{b.translator&&<small>Çev. {b.translator}</small>}<small>{b.number}. baskı</small></a>)}</div>
 {!h.books.length&&<p>Rafta henüz kitap yok.</p>}</div>
}
