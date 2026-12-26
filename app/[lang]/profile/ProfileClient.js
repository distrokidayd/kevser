"use client";

import { useEffect, useState, useRef } from "react";
import { SignInButton, useAuth, useUser, useClerk } from "@clerk/nextjs";
import PublisherForm from "../../components/PublisherForm";
import SealPreview from "../../components/SealPreview";
import CopyLinks from "../../components/CopyLinks";
import PopularLibrary,{usePopularLibrary} from "../../components/PopularLibrary";
import MemberLanguages from "../../components/MemberLanguages";

import {useParams,useRouter} from "next/navigation";
import {ClassicLibrary} from "../../components/ClassicShelf";
import ReportReview from "../../components/ReportReview";
import SocialInbox from "../../components/SocialInbox";
import ProfileScore from "../../components/ProfileScore";
import MemberInbox from "../../components/MemberInbox";
import {pinEdition,editionSection} from "../../lib/editionReturn.mjs";
import {languageNames,workUrl,workPaths} from "../../lib/classicLabels";
import catalog from "../../lib/klasikler.json";
import {libraryDestinations,librarySearch,editionLabel} from "../../lib/librarySearch.mjs";
import {draftIndex} from "../../lib/translationShelf.mjs";
import {mediaIndex,watchMediaIndex,mediaDownload} from "../../lib/mediaSlot.mjs";
import {writtenIndex,exportWrittenVersion} from "../../lib/writtenDrafts.mjs";
import sampleCatalog from "../../lib/popularSamples.json";
import {commentIndex,exportCommentVersion} from "../../lib/commentDrafts.mjs";
import {libraryHeaders} from "../../lib/sealedCopy.mjs";
import useClassicLibrary from "../../components/useClassicLibrary";

export default function ProfilePage(props) {
  const {user} = useUser();
  const {isLoaded,userId,sessionId}=useAuth();
  if(!isLoaded||(userId??null)!==(user?.id??null)||(userId&&!sessionId))return null;
  return <MemberProfile key={JSON.stringify([userId,sessionId,props.targetId])} {...props} sessionId={sessionId}/>;
}

function MemberProfile({sessionId,activeTab,section,targetId,showDemo,trialSeals,social}) {
  const lang = useParams()?.lang || "tr";
  const { user, isSignedIn } = useUser();
  const router = useRouter();
  const profileUrl = "/"+lang+"/profile";
  const target=catalog.find(book=>book.id===targetId);
  const selectedUrl = target ? profileUrl+"?sekme=kitaplik&eser="+workPaths[targetId].join("-")+"#muhur-ekle" : section ? profileUrl+"?sekme="+section : profileUrl;
  function setActiveTab(tab) {
    const name = {books:"kitaplik",wallet:"cuzdan",profile:"kimlik",publisher:"yayinci",messages:"mesajlar"}[tab];
    router.push(profileUrl+"?sekme="+name,{scroll:false});
  }

  const [books, setBooks] = useState([]);
  const library=useClassicLibrary();
  const [query,setQuery]=useState("");
  const [language,setLanguage]=useState("");
  const filtered=!!(query.trim() || language);
  const [drafts,setDrafts]=useState([]);
  const [media,setMedia]=useState([]);
  useEffect(()=>{
    if(activeTab!=="books"||!user?.id)return;
    let sequence=0;
    async function refreshMedia(){
      const current=++sequence;
      try{
        const rows=await mediaIndex(user.id,catalog,showDemo&&lang==="tr"?sampleCatalog:[]);
        if(current===sequence)setMedia(rows);
      }catch{if(current===sequence)setMedia(null)}
    }
    const unwatch=watchMediaIndex(refreshMedia);
    refreshMedia();
    window.addEventListener("focus",refreshMedia);
    window.addEventListener("pageshow",refreshMedia);
    return ()=>{sequence++;unwatch();window.removeEventListener("focus",refreshMedia);window.removeEventListener("pageshow",refreshMedia)};
  },[activeTab,user?.id,lang,showDemo]);
  const [comments,setComments]=useState([]);
  useEffect(()=>{
    if(activeTab!=="books"||!user?.id)return;
    function reload(){
      try{setDrafts(draftIndex(localStorage,user.id,catalog))}catch{setDrafts(null)}
      try{setComments([
        ...commentIndex(localStorage,user.id,catalog),
        ...writtenIndex(localStorage,user.id,catalog,showDemo&&lang==="tr"?sampleCatalog:[])
      ].sort((a,b)=>b.time-a.time))}catch{setComments(null)}
    }
    reload();
    window.addEventListener("storage",reload);
    window.addEventListener("pageshow",reload);
    return ()=>{window.removeEventListener("storage",reload);window.removeEventListener("pageshow",reload)};
  },[activeTab,user?.id,lang,showDemo]);
  const showPopular=showDemo&&lang==="tr"&&activeTab==="books"&&!target;
  const popular=usePopularLibrary(showPopular);
  const results=librarySearch(library.items,books,catalog,languageNames,query,language,drafts||[],popular.books,[...(comments||[]),...(media||[])].sort((a,b)=>b.time-a.time));
  function clearFilters(){setQuery("");setLanguage("");}
  const [booksLoading, setBooksLoading] = useState(true);
  const [booksError, setBooksError] = useState(false);
  const destinations=filtered?libraryDestinations(results,{shelfReady:!library.loading&&!library.error,booksReady:!booksLoading&&!booksError}).filter(([id])=>showPopular||id!=="populer-raf"):[];
  const [sealCode, setSealCode] = useState("");
  const [sealMessage, setSealMessage] = useState("");
  const [claiming,setClaiming]=useState(false);

  useEffect(()=>{
    if (isSignedIn && activeTab==="books" && window.location.hash==="#muhur-ekle") {
      document.getElementById("muhur-ekle")?.scrollIntoView({block:"start"});
    }
  },[isSignedIn,activeTab,targetId]);


  const {openUserProfile}=useClerk();

  const [publisherFormOpen, setPublisherFormOpen] = useState(false);
  const [publisherState,setPublisherState]=useState("loading");
  const [publisherRevision,recheckPublisher]=useState(0);
  useEffect(()=>{
    if(!isSignedIn||activeTab!=="publisher"||trialSeals)return;
    const control=new AbortController();
    setPublisherState("loading");
    fetch("/api/publisher/status",{headers:{"x-kevser-member":user.id,"x-kevser-session":sessionId},signal:control.signal,cache:"no-store"}).then(async res=>{
      if(!res.ok)throw Error();
      const data=await res.json();
      if(!control.signal.aborted)setPublisherState(data.status);
    }).catch(()=>{if(!control.signal.aborted)setPublisherState("error")});
    return ()=>control.abort();
  },[activeTab,isSignedIn,publisherRevision,sessionId,user?.id,trialSeals]);
  const booksRequest=useRef(null);
  useEffect(()=>{
    if(!isSignedIn||activeTab!=="books")return;
    loadBooks();
    return ()=>booksRequest.current?.abort();
  },[isSignedIn,activeTab]);
  async function loadBooks() {
    booksRequest.current?.abort();
    const control=booksRequest.current=new AbortController();
    try {
      setBooksLoading(true);
      setBooks([]);
      setBooksError(false);
      const res = await fetch("/api/get-my-books",{cache:"no-store",signal:control.signal,headers:libraryHeaders(user.id,sessionId)});
      const data = await res.json();
      if (!res.ok || !data.success || !Array.isArray(data.books)) throw Error();
      if(!control.signal.aborted)setBooks(data.books);
    } catch (err) {
      if(!control.signal.aborted)setBooksError(true);
    } finally {
      if(!control.signal.aborted)setBooksLoading(false);
    }
  }


  async function addBookBySeal() {
    if (claiming || !sealCode.trim()) return;
    setClaiming(true);

    try {
      setSealMessage("");
      const res = await fetch("/api/add-book-by-seal", {
        method: "POST",
        headers: { ...libraryHeaders(user.id,sessionId),"Content-Type": "application/json" },
        body: JSON.stringify({ seal_code: sealCode.trim(),target:target?workPaths[targetId].join("-"):undefined }),
      });

      const data = await res.json();

      if (!data.ok && !data.success) {
        setSealMessage(data.error || "Kitap eklenemedi.");
        return;
      }

      setSealMessage(data.message || "Kitap hesabınıza eklendi.");
      setSealCode("");
      clearFilters();
      await loadBooks();
    } catch {
      setSealMessage("Mühür doğrulanamadı. Tekrar deneyin.");
    } finally {setClaiming(false)}
  }

  if (!isSignedIn) {
    return (
      <main style={styles.page}>
        <section style={styles.hero}>
          <div>
            <div style={styles.kicker}>Kevser Profile</div>
            <h1 style={styles.title}>{activeTab==="books"?"Kitaplığım":"Profil"}</h1>
            <p style={styles.muted}>{activeTab==="books"?"Edindiğiniz baskıları, satın alınmayı bekleyenleri ve mühürlü nüshalarınızı görmek için giriş yapın.":"Profil sayfasını görmek için giriş yapmalısınız."}</p>
          </div>

          <SignInButton mode="modal" forceRedirectUrl={selectedUrl} signUpForceRedirectUrl={selectedUrl}>
            <button style={styles.primaryButton}>Giriş Yap</button>
          </SignInButton>
        </section>
        {trialSeals && activeTab==="books" && <SealPreview lang={lang} target={target} styles={styles}/>}
        {showPopular&&<PopularLibrary shelf={popular}/>}
      </main>
    );
  }


  return (
    <main style={styles.page}>
      <section style={styles.hero}>
        <div>
          <div style={styles.kicker}>Kevser Profile</div>
          <h1 style={styles.title}>Üye Merkezi</h1>
          <p style={styles.muted}>
            Kitapların, mühür kodların, mesajların, profil kimliğin, cüzdanın ve yayıncı/stüdyo durumun burada toplanır.
          </p>
        </div>

        <div style={styles.profileMini}>
          <div style={styles.avatar}>
            {user?.imageUrl?<img src={user.imageUrl} alt="" width="70" height="70" style={{borderRadius:"50%",objectFit:"cover"}}/>:(user?.firstName?.[0] || user?.username?.[0] || "K").toUpperCase()}
          </div>

          <div>
            <strong>{user?.username || user?.primaryEmailAddress?.emailAddress || "Kevser Üyesi"}</strong>
            <div><button style={styles.avatarButton} onClick={()=>openUserProfile()}>Hesabımı yönet</button></div>
          </div>
        </div>
      </section>

      <section style={styles.layout}>
        <aside style={styles.sidebar}>
          {isSignedIn && user?.id && <ProfileScore key={user.id}/>}
          <div style={styles.sideTitle}>Profil Menüsü</div>

          <SideButton active={activeTab === "messages"} onClick={() => setActiveTab("messages")}>
            Mesajlar
          </SideButton>

          <SideButton active={activeTab === "books"} onClick={() => setActiveTab("books")}>
            Kitaplık
          </SideButton>

          <SideButton active={activeTab === "wallet"} onClick={() => setActiveTab("wallet")}>
            Cüzdan
          </SideButton>

          <SideButton active={activeTab === "profile"} onClick={() => setActiveTab("profile")}>
            Profil
          </SideButton>

          <SideButton active={activeTab === "publisher"} onClick={() => setActiveTab("publisher")}>
            Yayıncı / Stüdyo
          </SideButton>
        </aside>

        <section style={styles.content}>
          {activeTab==="messages"&&user?.id&&(trialSeals||social)&&<SocialInbox key={user.id} member={user.id} trial={trialSeals}/>}
          {activeTab === "messages" && <MemberInbox onPublisher={()=>setActiveTab("publisher")}/>}

          {activeTab === "books" && (
            <>
              <div role="search" aria-label="Kitaplık" style={styles.actionRow}>
                <input type="search" list="library-suggestions" aria-label="Kitaplığımda eser, yazar, baskı kodu veya taslak ara"
                  style={{...styles.input,maxWidth:350}} placeholder="Eser, yazar, baskı kodu veya taslak ara"
                  value={query} onChange={e=>setQuery(e.target.value)}/>
                <datalist id="library-suggestions">{results.suggestions.map(name=><option key={name} value={name}/>)}</datalist>
                <select aria-label="Baskı dili" style={{...styles.input,maxWidth:180}} value={language} onChange={e=>setLanguage(e.target.value)}>
                  <option value="">Tüm baskı dilleri</option>
                  {results.languages.map(code=><option key={code} value={code}>{languageNames[code]||code}</option>)}
                </select>
                {filtered && <button style={styles.linkButton} onClick={clearFilters}>Filtreleri temizle</button>}
              </div>
              {destinations.length>0&&<nav aria-label="Kitaplık arama sonuçlarına git" style={styles.actionRow}>
                {destinations.map(([id,label,count])=>
                  <a key={id} href={"#"+id} style={styles.linkButton}>{label} ({count})</a>)}
              </nav>}
              <ClassicLibrary lang={lang} library={{...library,items:results.items}} filtered={filtered}/>
              {showPopular&&<div id="populer-raf" tabIndex={-1} style={{scrollMarginTop:135}}><PopularLibrary shelf={popular} visible={results.popular}/></div>}
              <section id="katki-taslaklari" tabIndex={-1} style={{...styles.card,scrollMarginTop:135}}>
                <h2 style={styles.cardTitle}>Katkı taslaklarım ({results.comments.length})</h2>
                <p style={styles.muted}>Bu tarayıcıda kaydettiğiniz sürümler. Yazı taslağına tıkladığınızda ilgili baskıda kayıtlı sürüm seçilir. Yazıda “Sürümü aç”, ses ve görüntüde “Taslağı aç” ile devam edebilirsiniz. Yazı ve kısa yorum yedeklerini baskıyı açmadan indirebilirsiniz. Alıntılar kısa yorum dosyasına dahildir. JSON dosyasını aynı baskının ilgili yazı veya kısa yorum alanında açabilirsiniz. Ses ve görüntü indirmelerinde yalnızca medya dosyası kaydedilir. Özel dosyalarınızı güvenli bir yerde saklayın.</p>
                {!comments&&<p role="alert">Yazı taslakları okunamadı.</p>}
                {!media&&<p role="alert">Medya taslakları okunamadı.</p>}
                {!results.comments.length?(!comments||!media)?null:
                  <p>{filtered?"Bu seçimle eşleşen katkı yok.":"Henüz katkı taslağı kaydetmediniz."}</p>:
                  <ul>{results.comments.map(d=><li key={d.edition+":"+(d.mediaTab||0)+":"+d.version}>
                    <a href={editionSection(d.popularPath||pinEdition(workUrl(lang,d.id,d.language,d.edition),d.edition),"sekme=katkilar")+(d.mediaTab?"#medya-taslagi-"+d.mediaTab+"-":d.written?"#yazi-surumu-":"#katki-taslak-")+d.version}>
                      {d.title} · {languageNames[d.language]||d.language}<small style={{overflowWrap:"anywhere"}}>{editionLabel(d)}</small> · {d.kind} · {d.draftTitle&&<strong>{d.draftTitle} · </strong>}{d.section}
                    </a>{" "}<small>{d.time?new Date(d.time).toLocaleString("tr-TR"):""}</small>
                    {!d.mediaTab&&<WrittenBackup draft={d}/>}
                    {d.mediaTab&&<MediaBackup draft={d} member={user?.id}/>}
                  </li>)}</ul>}
              </section>
              <section id="ceviri-taslaklari" tabIndex={-1} style={{...styles.card,scrollMarginTop:135}}>
                <h2 style={styles.cardTitle}>Çeviri taslaklarım ({results.drafts.length})</h2>
                <p style={styles.muted}>Bu tarayıcıda hesabınızla kaydettiğiniz sürümler. Bir sürümü açarak düzenleyebilir veya dosyaya kaydedebilirsiniz.</p>
                {!drafts?<p role="alert">Tarayıcı depolamasına erişilemedi.</p>:!results.drafts.length?
                  <p>{filtered?"Bu seçimle eşleşen taslak yok.":"Henüz kayıtlı çeviri taslağınız yok."}</p>:
                  <ul>{results.drafts.map(d=><li key={d.version}>
                    <a href={editionSection(pinEdition(workUrl(lang,d.id,d.language,d.editionId),d.editionId),"sekme=ceviriler#taslak-")+d.version}>
                      {d.title} · {languageNames[d.language]||d.language}<small style={{overflowWrap:"anywhere"}}>{editionLabel(d)}</small> → {d.target||"Dil seçilmedi"} · {d.section||"Bölüm belirtilmedi"}
                    </a>{" "} <small>{new Date(d.time).toLocaleString("tr-TR")}</small>
                  </li>)}</ul>}
              </section>
              <PanelHeader title="Mühürlü kitaplarım" desc="Edindiğiniz nüshanın mühür kodunu buradan ekleyebilirsiniz." />

              <section style={styles.twoGrid}>
                <div style={styles.card}>
                  <h2 id="muhurlu-nushalar" tabIndex={-1} style={{...styles.cardTitle,scrollMarginTop:135}}>Mühürlü nüshalar {!booksLoading && !booksError && `(${results.copies.length})`}</h2>

                  {booksLoading && <p style={styles.muted}>Yükleniyor...</p>}

                  {booksError && <div role="alert">Mühürlü nüshalar yüklenemedi. <button onClick={loadBooks} style={styles.linkButton}>Tekrar dene</button></div>}
                  {!booksLoading && !booksError && books.length === 0 && <p style={styles.muted}>Henüz mühürlü nüsha eklemediniz.</p>}

                  {!booksLoading && !booksError && books.length>0 && !results.copies.length && <p>Bu aramayla eşleşen mühürlü nüsha yok.</p>}
                  {results.copies.map((book) => (
                    <div key={book.id} style={styles.bookCard}>
                      <div style={styles.cover}>{book.title || book.book_slug || "Mühürlü nüsha"}</div>
                      <div>
                        <div style={styles.badge}>{book.verified ? "Mühür doğrulandı" : "Doğrulama bekliyor"}</div>
                        <h3>{book.title || book.book_slug || `Kitap · ${book.book_id}`}</h3>
                        <p style={styles.mutedSmall}>{[book.author,languageNames[book.language] || book.language].filter(Boolean).join(" · ")}</p>
                        {book.verified && <p style={styles.mutedSmall}>Mühür {book.sealHint} · Ana katkıda ×4, yanıtta ×1</p>}
                        <CopyLinks lang={lang} copy={book} styles={styles}/>
                      </div>
                    </div>
                  ))}
                </div>

                {trialSeals ? <SealPreview lang={lang} target={target} styles={styles}/> : <div id="muhur-ekle" style={{...styles.card,scrollMarginTop:130}}>
                  <h2 style={styles.cardTitle}>{target ? target.title+" · Mühür ekle" : "Kitap Ekle"}</h2>
                  {target && <p role="status">{booksLoading ? "Mühürler kontrol ediliyor…" : booksError ? "Mühür durumu kontrol edilemedi." :
                    books.some(b=>b.verified && b.workId===targetId)
                    ? "Bu eser için mührünüz var. Başka bir nüsha ekleyebilirsiniz. Aynı eserde oy gücünüz dört kat olarak kalır."
                    : target.author+" · "+target.title+" için doğrulanmış mühür bulunamadı."}</p>}
                  {target?<p style={styles.muted}>Burada yalnızca {target.title} için mühür ekleyebilirsiniz. Başka bir eserin kodu kullanılmaz. <a href={profileUrl+"?sekme=kitaplik#muhur-ekle"}>Başka bir kitap ekle</a></p>:
                  <p style={styles.muted}>Kitabın içindeki mühür kodunu gir. Sistem kodun hangi kitaba ait olduğunu tanır.</p>}

                  <input aria-label="Mühür kodu" disabled={claiming} style={styles.input} value={sealCode} onChange={(e) => {setSealCode(e.target.value);setSealMessage("")}} placeholder="Örn: KEV-7H2M9Q4A" />

                  <button disabled={claiming||!sealCode.trim()} onClick={addBookBySeal} style={styles.primaryButton}>
                    {claiming?"Mühür doğrulanıyor…":"Kitabı Hesabıma Ekle"}
                  </button>

                  {sealMessage && <div role="status" style={styles.notice}>{sealMessage}</div>}
                </div>}
              </section>
            </>
          )}

          {activeTab === "wallet" && (
            <section style={styles.card}>
              <PanelHeader title="Cüzdan" desc="Ödeme ve bakiye işlemleri henüz açılmadı." />
              <button style={styles.linkButton} onClick={()=>setActiveTab("books")}>Satın alınmayı bekleyen kitapları gör</button>
            </section>
          )}

          {activeTab === "profile" && (
            <>
              <PanelHeader title="Profil" desc="Hesap bilgilerinizi ve dil tercihlerinizi yönetin."/>
              <section style={styles.card}>
                <h2 style={styles.cardTitle}>{user.fullName||user.username||"Kevser üyesi"}</h2>
                <p>{user.primaryEmailAddress?.emailAddress}</p>
                <button style={styles.primaryButton} onClick={()=>openUserProfile()}>Profil fotoğrafı, iletişim ve güvenlik ayarları</button>
              </section>
              <MemberLanguages/>
            </>
          )}

          {activeTab === "publisher" && (
            <>
              <PanelHeader title="Yayıncı / Stüdyo" desc="Yayıncı başvurusu ve stüdyo erişimi burada yönetilir." />
              {!trialSeals&&<ReportReview/>}
              {showDemo && lang==="tr" && <p><a href="/tr/inceleme-denemesi">Örnek şikâyet ve itiraz sürecini dene →</a></p>}

              <section style={styles.twoGrid}>
                {trialSeals?<div style={styles.studioCard}>
                  <h2 style={styles.cardTitle}>Yayıncı başvurusunu dene</h2>
                  <p style={styles.muted}>Örnek bilgilerle formu doldurun, sesli kabulü dinleyin ve yönetici kararını deneyin. Bilgileriniz ve ses dosyanız gönderilmez.</p>
                  <a href="/tr/basvuru-denemesi" style={styles.linkButton}>Örnek başvuruyu aç →</a>
                </div>:["none","rejected"].includes(publisherState)&&<div style={styles.studioCard}>
                  <h2 style={styles.cardTitle}>Yayıncı Olarak Başvur</h2>
                  <p style={styles.muted}>Sosyal medya, website, deneyim, anlaşma metni ve sesli kabul ile başvuru yapılır.</p>

                  <button onClick={() => setPublisherFormOpen(!publisherFormOpen)} style={styles.primaryButton}>
                    {publisherFormOpen ? "Formu Kapat" : "Başvuru Formunu Aç"}
                  </button>

                  {showDemo&&<p><a href="/tr/basvuru-denemesi">Örnek başvuruyu dene →</a></p>}
                  {publisherFormOpen&&<PublisherForm sessionId={sessionId} user={user} onSent={()=>{setPublisherFormOpen(false);recheckPublisher(n=>n+1)}}/>}
                </div>}

                <div style={styles.card}>
                  <h2 style={styles.cardTitle}>Yayıncı stüdyosu</h2>
                  <p role="status">{trialSeals?"Deneme stüdyosu örnek kitaplarla açılır.":{loading:"Durum kontrol ediliyor…",approved:"Stüdyo erişiminiz açık.",pending:"Başvurunuz inceleniyor.",rejected:"Başvurunuz reddedildi. Sistem mesajlarını kontrol edin.",sync:"Başvurunuz onaylandı ancak erişim henüz tanımlanmadı.",none:"Stüdyo erişimi yayıncı onayıyla açılır.",error:"Durum alınamadı."}[publisherState]}</p>
                  <div style={styles.actionRow}>
                    {publisherState==="approved"&&<a style={styles.primaryButton} href={profileUrl.replace(/profile$/,"studyo")}>Stüdyoya git →</a>}
                    {showDemo&&<a style={styles.linkButton} href={`/${lang}/studyo-onizleme`}>Stüdyoyu dene</a>}
                    {!trialSeals&&<button style={styles.smallButton} disabled={publisherState==="loading"} onClick={()=>recheckPublisher(n=>n+1)}>Durumu yenile</button>}
                  </div>
                </div>
              </section>
            </>
          )}
        </section>
      </section>
    </main>
  );
}

function MediaBackup({draft,member}){
  const clerk=useClerk();
  const active=useRef(false);
  const [state,setState]=useState("");
  useEffect(()=>{active.current=true;return ()=>{active.current=false}},[]);
  async function download(){
    if(!member||clerk.user?.id!==member||state==="busy")return;
    setState("busy");
    try{
      const {blob,name}=await mediaDownload(member,draft);
      if(!active.current||clerk.user?.id!==member)return;
      const link=document.createElement("a");
      const url=URL.createObjectURL(blob);
      link.href=url;
      link.download=name;
      try{link.click()}finally{setTimeout(()=>URL.revokeObjectURL(url),30000)}
      setState("");
    }catch(err){if(active.current)setState(err.message==="stale"?"stale":"error")}
  }
  const label=draft.mediaTab===2?"Ses dosyasını indir":"Görüntü dosyasını indir";
  return <> <button type="button" disabled={!member||state==="busy"} onClick={download}
    style={{...styles.linkButton,color:"#11564e",marginBlock:4}}
    aria-label={draft.title+" · "+draft.draftTitle+" · "+label}>{state==="busy"?"Hazırlanıyor…":label}</button>
    {state==="stale"&&<span role="alert"> Taslak değişti veya silindi. Kitaplığınızı yenileyin.</span>}
    {state==="error"&&<span role="alert"> Dosya okunamadı. Bu tarayıcıdaki kaydı kontrol edin.</span>}</>;
}

function WrittenBackup({draft}){
  const label=draft.written?"Yazı yedeğini indir":"Kısa yorum yedeğini indir";
  const exportVersion=draft.written?exportWrittenVersion:exportCommentVersion;
  const {user,isLoaded,isSignedIn}=useUser();
  const [error,setError]=useState(false);
  function download(){
    try{
      const data=exportVersion(localStorage,user?.id,draft.edition,draft.version);
      const link=document.createElement("a");
      const url=URL.createObjectURL(new Blob([data],{type:"application/json"}));
      link.href=url;
      link.download=(draft.written?"Kevser-yazi-":"Kevser-katki-")+draft.edition+"-"+draft.version+".json";
      try{link.click()}finally{setTimeout(()=>URL.revokeObjectURL(url),30000)}
      setError(false);
    }catch{setError(true)}
  }
  return <> <button type="button" disabled={!isLoaded||!isSignedIn} onClick={download}
    style={{...styles.linkButton,color:"#11564e",marginBlock:4}}
    aria-label={[draft.title,draft.draftTitle||draft.section,label].filter(Boolean).join(" · ")}>{label}</button>
    {error&&<span role="alert"> Bu sürüm indirilemedi. Kitaplığınızı yenileyip tekrar deneyin.</span>}</>;
}

function SideButton({ active, onClick, children }) {
  return (
    <button onClick={onClick} style={active ? styles.sideButtonActive : styles.sideButton}>
      {children}
    </button>
  );
}

function PanelHeader({ title, desc, action }) {
  return (
    <div style={styles.panelHeader}>
      <div>
        <h2 style={styles.panelTitle}>{title}</h2>
        <p style={styles.muted}>{desc}</p>
      </div>
      {action}
    </div>
  );
}


const styles = {
  page: { minHeight: "100vh", padding: "44px 32px 80px", color: "#163242", background: "linear-gradient(180deg, #f8fdff 0%, #eef9ff 36%, #eefaf7 68%, #d7f1f5 100%)" },
  hero: { maxWidth: "1420px", margin: "0 auto 26px", display: "flex", justifyContent: "space-between", gap: "28px", alignItems: "center", background: "rgba(255,255,255,.76)", border: "1px solid rgba(15,59,77,.14)", borderRadius: "34px", padding: "30px", boxShadow: "0 24px 80px rgba(19,68,89,.12)" },
  kicker: { color: "#0fb7a6", letterSpacing: "4px", textTransform: "uppercase", fontSize: "12px", fontWeight: 900 },
  title: { fontFamily: "Georgia, serif", color: "#0f3b4d", fontSize: "44px", margin: "10px 0" },
  muted: { color: "#5d7685", lineHeight: 1.7 },
  mutedSmall: { color: "#5d7685", fontSize: "13px", lineHeight: 1.6 },
  profileMini: { display: "flex", alignItems: "center", gap: "16px", minWidth: "330px", background: "rgba(255,255,255,.75)", border: "1px solid rgba(15,59,77,.14)", borderRadius: "24px", padding: "16px" },
  avatar: { width: "78px", height: "78px", borderRadius: "50%", background: "linear-gradient(135deg,#fff,#0fb7a6)", border: "4px solid white", display: "grid", placeItems: "center", fontSize: "28px", fontWeight: 900, color: "#0f3b4d" },
  avatarButton: { border: "none", background: "#0fb7a6", color: "white", borderRadius: "999px", padding: "9px 13px", fontWeight: 900, marginTop: "8px", cursor: "pointer" },
  layout: { maxWidth: "1420px", margin: "0 auto", display: "grid", gridTemplateColumns: "280px minmax(0,1fr)", gap: "24px", alignItems: "start" },
  sidebar: { position: "sticky", top: "102px", background: "rgba(255,255,255,.76)", border: "1px solid rgba(15,59,77,.14)", borderRadius: "28px", padding: "18px", boxShadow: "0 24px 80px rgba(19,68,89,.12)" },
  sideTitle: { color: "#0fb7a6", letterSpacing: "3px", textTransform: "uppercase", fontSize: "12px", fontWeight: 900, margin: "4px 0 14px" },
  sideButton: { width: "100%", border: "1px solid rgba(15,59,77,.14)", background: "white", color: "#0f3b4d", borderRadius: "18px", padding: "16px", marginBottom: "10px", textAlign: "left", fontSize: "16px", fontWeight: 900, cursor: "pointer" },
  sideButtonActive: { width: "100%", border: "1px solid #0fb7a6", background: "#0fb7a6", color: "white", borderRadius: "18px", padding: "16px", marginBottom: "10px", textAlign: "left", fontSize: "16px", fontWeight: 900, cursor: "pointer" },
  content: { background: "rgba(255,255,255,.76)", border: "1px solid rgba(15,59,77,.14)", borderRadius: "34px", padding: "26px", boxShadow: "0 24px 80px rgba(19,68,89,.12)", minHeight: "950px" },
  panelHeader: { display: "flex", justifyContent: "space-between", gap: "20px", alignItems: "flex-start", borderBottom: "1px solid rgba(15,59,77,.1)", paddingBottom: "20px", marginBottom: "22px" },
  panelTitle: { fontFamily: "Georgia, serif", color: "#0f3b4d", fontSize: "34px", margin: "0 0 10px" },
  messageGrid: { display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: "18px" },
  messageBox: { background: "rgba(255,255,255,.82)", border: "1px solid rgba(15,59,77,.14)", borderRadius: "26px", padding: "20px", minHeight: "330px" },
  messageBoxExpanded: { gridColumn: "1 / -1", background: "rgba(255,255,255,.9)", border: "1px solid rgba(15,59,77,.14)", borderRadius: "26px", padding: "20px", minHeight: "790px" },
  boxTop: { display: "flex", justifyContent: "space-between", gap: "14px", alignItems: "center", borderBottom: "1px solid rgba(15,59,77,.1)", paddingBottom: "14px", marginBottom: "14px" },
  expandButton: { border: "1px solid #0fb7a6", color: "#0fb7a6", background: "white", borderRadius: "999px", padding: "9px 13px", fontWeight: 900, cursor: "pointer" },
  messageCard: { background: "white", border: "1px solid rgba(15,59,77,.1)", borderRadius: "18px", padding: "15px", marginBottom: "12px" },
  meta: { color: "#5d7685", fontSize: "13px", fontWeight: 700 },
  actionRow: { display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "10px" },
  smallButton: { border: "1px solid rgba(15,59,77,.14)", background: "white", color: "#0f3b4d", borderRadius: "999px", padding: "9px 12px", fontWeight: 800, cursor: "pointer" },
  dangerButton: { border: "1px solid #fecaca", background: "white", color: "#b91c1c", borderRadius: "999px", padding: "9px 12px", fontWeight: 800, cursor: "pointer" },
  primaryButton: { border: "none", background: "#0fb7a6", color: "white", borderRadius: "999px", padding: "12px 16px", fontWeight: 900, cursor: "pointer", textDecoration: "none" },
  goldButton: { border: "none", background: "#d49b1f", color: "white", borderRadius: "999px", padding: "12px 16px", fontWeight: 900, cursor: "pointer" },
  twoGrid: { display: "grid", gridTemplateColumns: "1.1fr .9fr", gap: "18px" },
  card: { background: "rgba(255,255,255,.86)", border: "1px solid rgba(15,59,77,.14)", borderRadius: "26px", padding: "22px" },
  cardWide: { gridColumn: "1 / -1", background: "rgba(255,255,255,.86)", border: "1px solid rgba(15,59,77,.14)", borderRadius: "26px", padding: "22px" },
  cardTitle: { fontFamily: "Georgia, serif", color: "#0f3b4d", fontSize: "28px", margin: "0 0 12px" },
  input: { width: "100%", border: "1px solid rgba(15,59,77,.16)", background: "white", borderRadius: "16px", padding: "14px", margin: "12px 0", fontSize: "15px", boxSizing: "border-box" },
  textarea: { width: "100%", minHeight: "100px", border: "1px solid rgba(15,59,77,.16)", background: "white", borderRadius: "16px", padding: "14px", margin: "12px 0", fontSize: "15px", boxSizing: "border-box" },
  bookCard: { display: "grid", gridTemplateColumns: "96px 1fr", gap: "16px", alignItems: "start", background: "white", border: "1px solid rgba(15,59,77,.1)", borderRadius: "22px", padding: "16px", marginTop: "14px" },
  cover: { height: "130px", borderRadius: "18px", background: "linear-gradient(135deg,#f8fdff,#c9f2ed)", display: "grid", placeItems: "center", textAlign: "center", color: "#0f3b4d", fontWeight: 900, border: "1px solid rgba(15,59,77,.14)" },
  badge: { display: "inline-block", background: "#dcfce7", color: "#166534", borderRadius: "999px", padding: "6px 10px", fontSize: "12px", fontWeight: 900 },
  linkButton: { border: "1px solid #0fb7a6", color: "#0fb7a6", background: "white", borderRadius: "999px", padding: "9px 12px", fontWeight: 800, cursor: "pointer", textDecoration: "none" },
  notice: { marginTop: "14px", background: "rgba(15,183,166,.1)", border: "1px solid rgba(15,183,166,.18)", color: "#0f3b4d", borderRadius: "18px", padding: "12px" },
  walletGrid: { display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: "18px", marginBottom: "18px" },
  balance: { display: "block", fontSize: "30px", color: "#0f3b4d", marginTop: "8px" },
  profileGrid: { display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: "18px" },
  pills: { display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "12px", marginBottom: "14px" },
  pill: { background: "#0fb7a6", color: "white", borderRadius: "999px", padding: "8px 12px", fontWeight: 900 },
  warning: { background: "#fff7ed", color: "#9a3412", border: "1px solid #fed7aa", borderRadius: "18px", padding: "14px", lineHeight: 1.6, marginBottom: "14px" },
  religionGrid: { display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: "10px", margin: "12px 0" },
  religionGridTwo: { display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: "10px", margin: "12px 0" },
  choice: { border: "1px solid rgba(15,59,77,.14)", background: "white", color: "#0f3b4d", borderRadius: "16px", padding: "13px", fontWeight: 900, textAlign: "center", cursor: "pointer" },
  choiceActive: { border: "1px solid #0fb7a6", background: "#0fb7a6", color: "white", borderRadius: "16px", padding: "13px", fontWeight: 900, textAlign: "center", cursor: "pointer" },
  innerCard: { background: "white", border: "1px solid rgba(15,59,77,.12)", borderRadius: "22px", padding: "16px", marginTop: "14px" },
  studioCard: { background: "linear-gradient(135deg, rgba(212,155,31,.18), rgba(255,255,255,.85))", border: "1px solid rgba(15,59,77,.14)", borderRadius: "26px", padding: "22px" },
  formBox: { marginTop: "18px", background: "rgba(255,255,255,.72)", border: "1px solid rgba(15,59,77,.12)", borderRadius: "24px", padding: "18px" },
  agreementBox: { background: "white", border: "1px solid rgba(15,59,77,.12)", borderRadius: "20px", padding: "16px", marginTop: "14px" },
  agreementText: { maxHeight: "180px", overflow: "auto", background: "#f8fdff", border: "1px solid rgba(15,59,77,.12)", borderRadius: "16px", padding: "14px", color: "#0f3b4d", lineHeight: 1.7 },
  checkboxLabel: { display: "flex", gap: "10px", alignItems: "center", marginTop: "12px", fontWeight: 800 },
};
