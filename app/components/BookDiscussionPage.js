"use client";

import { useEffect, useState, useRef } from "react";
import {voteReceipt} from "../lib/votePreview.mjs";
import {voteTarget} from "../lib/voteReturn.mjs";
import {archiveView,publicationMatches} from "../lib/publication.mjs";
import {originDiscussion} from "../lib/readerLinks.mjs";
import {workUrl} from "../lib/classicLabels";
import {useParams} from "next/navigation";
import {SignInButton,useAuth} from "@clerk/nextjs";
import {readerHeaders,canShowReplyForm,suspendedReplies,activeDiscussions,watchReaderReturn} from "../lib/readerReplies.mjs";
import ReplyAuthor from "./ReplyAuthor";
import ReaderBook from "./ReaderBook";
import ReaderPeople from "./ReaderPeople";
import {copyToWritten,passageToWritten} from "../lib/legacyWritten.mjs";
import {useLanguage} from "../context/LanguageContext";
import ContributionDesk from "./ContributionDesk";
import RemoveReaderItem from "./RemoveReaderItem";
import BookRoom from "./BookRoom";
import DiscussionReply from "./DiscussionReply";
import BookSections from "./BookSections";
import {sampleEditorKey} from "../lib/sampleContributions.mjs";
import SampleContributions from "./SampleContributions";
import layout from "./discussionLayout.module.css";
import VoteDialog,{GuestReaderAction} from "./VoteDialog";
import {publicationChoices} from "../lib/editionShelf.mjs";
import SelectionProgress from "./SelectionProgress";
import BookTranslationDraft from "./BookTranslationDraft";
import SealReturn from "./SealReturn";
import MediaContribution from "./MediaContribution";
import ReaderMedia from "./ReaderMedia";
import TranslatedContent from "./TranslatedContent";
import {contributionText,takePassage,selectionSlot} from "../lib/passageDraft.mjs";
import CommentDrafts from "./CommentDrafts";
import CommentFile from "./CommentFile";
import {quickCommentScope,kinds,commentLanguages,validCommentLanguage} from "../lib/commentDrafts.mjs";
const mediaLabels={video:"Video anlatısı",audio:"Sesli açıklama",image:"Görsel katkı"};

import {cardReportTarget} from "../lib/appealWindow.mjs";

function CardReport({target,busy,send}){
  const [message,tell]=useState("");
  const [sent,finish]=useState(false);
  if(sent)return <p role="status">{message}</p>;
  return <details style={{marginBlock:12}}>
    <summary style={{cursor:"pointer",color:"#86394b"}}>{target.reply_id?"Yanıtı":"Katkıyı"} şikâyet et</summary>
    <form onSubmit={async e=>{
      e.preventDefault();
      const reason=new FormData(e.currentTarget).get("reason").trim();
      const result=await send({...target,reason},tell);
      if(result)finish(true);
    }}>
      <label>Şikâyet gerekçesi (isteğe bağlı)<textarea name="reason" disabled={busy} rows={3} style={{display:"block",width:"100%",boxSizing:"border-box"}}/></label>
      <button type="submit" disabled={busy}>İncelemeye gönder</button>
      <button type="button" disabled={busy} onClick={e=>{e.currentTarget.form.reset();e.currentTarget.closest("details").open=false;tell("")}}>Vazgeç</button>
      <p role="status">{message}</p>
    </form>
  </details>;
}

export default function BookPage({sample, credits, editions, relations=false, title="Rubailer", author="Ömer Hayyam", bookSlug="omerhayyam-rubailer", editionPanel, languageLabel, showTranslations=false, showMedia=false, trialVotes=false, editionKey="246-fa"}) {
  const [round,setRound]=useState(null);
  const [lastVote,setLastVote]=useState(null);
  const [voteRevision,refreshVotes]=useState(0);
  function readerVote(item,reply=false){
    const key=JSON.stringify([userId,editionKey,reply,item.id]);
    return <>
      <VoteDialog edition={editionKey} compact reply={reply} title={title} total={item.score} id={item.id} onSaved={async result=>{
        refreshVotes(n=>n+1);
        setLastVote({key,message:voteReceipt(result,reply)});
        if(reply)await loadThreads().catch(()=>{});
        else await loadComments();
      }}/>
      {lastVote?.key===key&&<small role="status" style={{display:"block",color:"#11564e",background:"#eff8f2",padding:8}}>
        {lastVote.message}
        {reply&&threadError&&" Yanıtların güncel puanları yüklenemedi."}
        {!reply&&commentState==="error"&&" Katkıların güncel puanları yüklenemedi."}
      </small>}
    </>;
  }
  const [mediaRecording,setMediaRecording]=useState(false);
  const [translationScope,visitTranslation]=useState(null);
  const [expandedPanel, setExpandedPanel] = useState(null);
  const [usageVersion,refreshUsage]=useState(0);
  const [comments, setComments] = useState([]);
  const [commentState,setCommentState]=useState(sample?"ready":"loading");
  const [removal,allowRemoval]=useState(false);
  const [replyMedia,allowReplyMedia]=useState(false);
  const [replyVotes,allowReplyVotes]=useState(false);
  const [authorReplies,allowAuthor]=useState(false);
  const threadSequence=useRef(0);
  const [threadError,setThreadError]=useState(false);
  const [threadsReady,setThreadsReady]=useState(false);
  const commentSequence=useRef(0);
  const [returnId,setReturnId]=useState(null);
  const [receipt,setReceipt]=useState(null);
  const receiptBox=useRef(null);
  useEffect(()=>{
    if(receipt&&commentState!=="loading")receiptBox.current?.scrollIntoView({block:"nearest"});
  },[receipt,commentState]);
  const [threadRows, setThreads] = useState([]);
  const threads=activeDiscussions(threadRows,comments);
  const [commentText, setCommentText] = useState("");
  const [passage,setPassage]=useState(null);
  const [kind,setKind]=useState("Yorum");
  const content=contributionText(passage,kind,commentText);
  const {isLoaded,isSignedIn,userId,sessionId}=useAuth();
  const draftScope=quickCommentScope({isLoaded,userId,sessionId,editionKey,bookSlug,trialVotes,sample});
  const [owner,setOwner]=useState(draftScope);
  const viewScope=JSON.stringify([userId,sessionId,isLoaded,editionKey,bookSlug,trialVotes,!!sample]);
  useEffect(()=>{if(showTranslations)visitTranslation(viewScope)},[showTranslations,viewScope]);
  const [loadedScope,markScope]=useState(viewScope);
  const switched=!draftScope||owner!==draftScope;
  useEffect(()=>{
    setReceipt(null);
    setLastVote(null);
    if(showTranslations||!isLoaded||!userId||trialVotes)return;
    function resume(){
      const id=voteTarget(location.hash);
      setReturnId(id);
      if(id)setExpandedPanel("commentary");
    }
    resume();
    window.addEventListener("hashchange",resume);
    return ()=>window.removeEventListener("hashchange",resume);
  },[showTranslations,isLoaded,userId,trialVotes,editionKey]);
  useEffect(()=>{
    if(!returnId||expandedPanel!=="commentary"||commentState!=="ready")return;
    const target=document.getElementById("oy-"+returnId)||document.getElementById("oy-kapali");
    target?.focus({preventScroll:true});
    target?.scrollIntoView({block:"center"});
  },[returnId,expandedPanel,commentState]);
  useEffect(()=>{
    if(!draftScope||!switched)return;
    setCommentText("");setPassage(null);setKind("Yorum");setSendStatus("");setNeedsSeal(false);
    chooseLanguage(null);
    setOwner(draftScope);
  },[draftScope,switched]);
  useEffect(()=>{
    if(!showTranslations&&location.hash.startsWith("#katki-taslak-")){
      setExpandedPanel("commentary");return;
    }
    if(!draftScope || showTranslations || location.hash!=="#katki-yaz")return;
    try{
      const saved=takePassage(sessionStorage,editionKey,selectionSlot(editionKey,false,userId,sessionId));
      if(saved)setPassage(saved);
    }catch{setSendStatus("Alıntı açılamadı. Okuma sayfasından yeniden seçin.")}
    setExpandedPanel("commentary");
  },[editionKey,showTranslations,isLoaded,userId,sessionId,draftScope]);
  useEffect(()=>{
    if(expandedPanel==="commentary" && (location.hash==="#katki-yaz"||location.hash.startsWith("#katki-taslak-"))){
      document.getElementById("katki-yaz")?.scrollIntoView({block:"center"});
    }
  },[expandedPanel,commentState]);
  const {lang="tr"}=useParams();
  const [needsSeal,setNeedsSeal]=useState(false);
  const sealUrl="/"+encodeURIComponent(lang)+"/profile?sekme=kitaplik&eser="+encodeURIComponent(bookSlug)+"#muhur-ekle";
  const [openThread, setOpenThread] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedReport, setSelectedReport] = useState(null);
  const [reportBusy,setReportBusy]=useState(false);
  const [appealMessage, setAppealMessage] = useState("");

  const [sending,setSending]=useState(false), [sendStatus,setSendStatus]=useState("");
  const {readingLanguage,loadingLanguage}=useLanguage();
  const [languageChoice,chooseLanguage]=useState(null);
  const commentLanguage=languageChoice?.scope===viewScope?languageChoice.value:
    validCommentLanguage(readingLanguage)?readingLanguage:"Türkçe";
  const [guestCopy,setGuestCopy]=useState(null);
  useEffect(()=>{setGuestCopy(null)},[isLoaded,userId,editionKey,sessionId]);
  function transferDraft(){
    if(!isLoaded||loadingLanguage||switched||sending)return;
    try{
      if(!userId){
        setGuestCopy({edition:editionKey,draft:passageToWritten(editionKey,{kind,text:commentText,passage,readingLanguage:commentLanguage})});
        setExpandedPanel(null);
        return;
      }
      const version=copyToWritten(localStorage,userId,editionKey,{kind,text:commentText,passage,readingLanguage:commentLanguage});
      setExpandedPanel(null);
      setSendStatus("Yazı ayrı bir sürüme kopyalandı. Asıl taslak korunuyor.");
      location.hash="yazi-surumu-"+version;
    }catch{setSendStatus("Taslak kopyalanamadı. Yazınız burada korunuyor.")}
  }
  const maxChars = 5000;
  const isFullscreen =
    expandedPanel === "commentary" || expandedPanel === "discussion";

  useEffect(() => {
    markScope(viewScope);
    setSelectedUser(null);
    if(sample||showTranslations)return;
    setRound(null);
    setComments([]);
    setThreadsReady(false);
    setThreads([]);
    allowRemoval(false);allowReplyMedia(false);allowReplyVotes(false);allowAuthor(false);
    if(!isLoaded)return;
    loadComments();
    loadThreads().catch(()=>{});
    const stop=watchReaderReturn(window,document,()=>{
      refreshVotes(n=>n+1);
      loadComments(true);
      loadThreads().catch(()=>{});
    });
    return ()=>{
      stop();
      threadSequence.current++;
      commentSequence.current++;
    };
  }, [showTranslations,bookSlug,userId,isLoaded,sample,editionKey,viewScope,sessionId]);

  async function loadComments(background=false) {
    const sequence=++commentSequence.current;
    if(background!==true)setCommentState("loading");
    try {
    const res = await fetch("/api/get-contributions", {
      method: "POST",
      headers: {
        ...readerHeaders(userId,sessionId),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        book_slug: bookSlug,edition:editionKey,
      }),
    });

    const data = await res.json();

    if(sequence!==commentSequence.current)return;
    if (data.ok) {
      setComments(data.data || []);
      setCommentState("ready");
    } else {throw Error();}
    } catch {if(sequence===commentSequence.current)setCommentState("error");
    }
  }

  async function loadThreads() {
    const sequence=++threadSequence.current;
    setThreadError(false);
    try {
    const res = await fetch("/api/get-discussions", {
      method: "POST",
      headers: {
        ...readerHeaders(userId,sessionId),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        book_slug: bookSlug,edition:editionKey,
      }),
    });

    const data = await res.json();

    if(sequence!==threadSequence.current)return;
    if(!data.ok||!Array.isArray(data.data))throw Error("Yanıtlar yüklenemedi.");
    allowRemoval(data.ownerRemoval===true);
    allowReplyMedia(data.replyMedia===true);
    allowReplyVotes(data.replyVotes===true);
    allowAuthor(data.authorReplies===true);
    setThreads(data.data);
    setThreadsReady(true);
    } catch(error) {
      if(sequence===threadSequence.current)setThreadError(true);
      throw error;
    }
  }

  const submissionVersion=useRef(0);
  useEffect(()=>{
    setSending(false);
    return ()=>{submissionVersion.current++};
  },[draftScope]);
  async function sendComment() {
    if (!isLoaded || loadingLanguage || switched || trialVotes || sample || sending || !commentText.trim() || !isSignedIn || content.length>maxChars) return;
    const version=++submissionVersion.current;
    setSending(true);
    setSendStatus("");
    try {
      const response=await fetch("/api/create-contribution",{
        method:"POST",headers:{...readerHeaders(userId,sessionId),"Content-Type":"application/json"},
        body:JSON.stringify({member:userId,content,language:commentLanguage,type:"commentary",book_slug:bookSlug})
      });
      const result=await response.json();
      if(version!==submissionVersion.current)return;
      if(response.ok||response.status===429)refreshUsage(v=>v+1);
      setNeedsSeal(response.status===403);
      if(!response.ok || !result.ok) throw Error(result.error || "Gönderim doğrulanamadı.");
      setCommentText("");
      setPassage(null);
      setSendStatus("Katkınız kaydedildi.");
      await loadComments().catch(()=>version===submissionVersion.current&&setSendStatus("Katkınız kaydedildi. Listeyi görmek için sayfayı yenileyin."));
    } catch(error){
      if(version===submissionVersion.current)setSendStatus(error.message || "Gönderim doğrulanamadı. Tekrar deneyebilirsiniz.");
    } finally { if(version===submissionVersion.current)setSending(false); }
  }
  async function showReply(threadId) {
    await loadThreads();
    setOpenThread(threadId);
    setExpandedPanel("discussion");
    requestAnimationFrame(()=>document.getElementById("thread-"+threadId)?.scrollIntoView({block:"start"}));
  }
  const reviewVersion=useRef(0),reportRequests=useRef(new Map());
  useEffect(()=>{
    setSelectedReport(null);setAppealMessage("");setReportBusy(false);
    return ()=>{reviewVersion.current++;reportRequests.current.clear()};
  },[userId,sessionId,editionKey,isLoaded]);
  async function reportContent(payload,notify=setSelectedReport) {
    if(trialVotes||reportBusy||!isLoaded||switched)return;
    if(!userId){notify("Şikâyet göndermek için giriş yapın.");return}
    const current=reviewVersion.current;
    setReportBusy(true);notify("");
    try{
    const key=JSON.stringify([userId,payload.contribution_id,payload.reply_id,payload.reason?.trim()||"Uygunsuz içerik"]);
    if(!reportRequests.current.has(key))reportRequests.current.set(key,crypto.randomUUID());
    const response=await fetch("/api/report-content", {
      method: "POST",
      headers: {
          ...readerHeaders(userId,sessionId),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({...payload,requestId:reportRequests.current.get(key)}),
    });

    const result=await response.json();
    if(current!==reviewVersion.current)return;
    if(response.status===409)notify(result.error);
    else if(response.status===401)notify("Şikâyet göndermek için giriş yapın.");
    else if(response.ok&&result.ok===true){notify(result.duplicate?"Bu şikâyet zaten kayıtlı.":"Şikâyet yayıncı havuzuna iletildi.");return true}
    else notify("Şikâyetin kaydedildiği doğrulanamadı.");
    }catch{if(current===reviewVersion.current)notify("Şikâyetin kaydedildiği doğrulanamadı.")}
    finally{if(current===reviewVersion.current)setReportBusy(false)}
  }

  async function createAppeal(contributionId,replyId) {
    if(trialVotes||!isLoaded||switched||!userId)return;
    const current=reviewVersion.current;
    try {
      setAppealMessage("");

      const reason = window.prompt("İtiraz sebebinizi yazın:");

      if (!reason || !reason.trim()) {
        return;
      }

      const res = await fetch("/api/create-appeal", {
        method: "POST",
        headers: {
          ...readerHeaders(userId,sessionId),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contributionId,
          replyId,
          reason: reason.trim(),
        }),
      });

      const data = await res.json();

      if(current!==reviewVersion.current)return;
      if (!data.success) {
        if(replyId&&[409,410].includes(res.status))await loadThreads().catch(()=>{});
        if(current!==reviewVersion.current)return;
        setAppealMessage(data.error || "İtiraz gönderilemedi.");
        return;
      }

      setAppealMessage(data.message || "İtirazınız yöneticiye iletildi.");
      if(replyId){
        setThreads(rows=>rows.map(t=>({...t,discussion_replies:t.discussion_replies?.map(r=>
          r.id===replyId&&r.user_id===userId?{...r,appeal:{state:"sent"}}:r)})));
      }else setComments(rows=>rows.map(row=>row.id===contributionId?{...row,appeal:{state:"sent"}}:row));
    } catch (error) {
      if(current!==reviewVersion.current)return;
      setAppealMessage("İtiraz gönderilirken hata oluştu.");
    }
  }

  function scrollTop() {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function scrollBottom() {
    window.scrollTo({
      top: document.body.scrollHeight,
      behavior: "smooth",
    });
  }

  const [issue,setIssue]=useState("");
  const [phrase,setPhrase]=useState("");
  const [onlyMine,setOnlyMine]=useState(false);
  const [inviteSignIn,setInviteSignIn]=useState(false);
  const publications=useRef(null);
  useEffect(()=>{setIssue("");setPhrase("");setOnlyMine(false);setInviteSignIn(false)},[viewScope]);
  useEffect(()=>{
    if(!isLoaded||showTranslations||loadedScope!==viewScope)return;
    function reveal(){
      const filter=archiveView(location.hash,isSignedIn);
      if(!filter)return;
      setExpandedPanel(null);
      setIssue(filter.issue);setPhrase("");setOnlyMine(filter.onlyMine);
      setInviteSignIn(filter.inviteSignIn);
      if(publications.current){
        publications.current.open=true;
        publications.current.scrollIntoView({block:"start"});
      }
    }
    reveal();
    window.addEventListener("hashchange",reveal);
    return ()=>window.removeEventListener("hashchange",reveal);
  },[showTranslations,isLoaded,isSignedIn,userId,editionKey,viewScope,loadedScope]);
  const published = comments.filter(item=>item.edition!=null && item.status==="active").sort((a,b)=>b.edition-a.edition);
  const choices=publicationChoices(round,published);
  const issues=choices.map(choice=>choice.number);
  const noLocalEntries=issue?choices.some(choice=>choice.number===Number(issue)&&!choice.count):!published.length&&choices.length>0;
  const matches=published.filter(item=>publicationMatches(item,issue,phrase,onlyMine,userId));
  const [previewNotes,setPreviewNotes]=useState(null);
  const editorKey=translation=>sampleEditorKey(sample,{userId,sessionId,isLoaded,editionKey},translation);
  const allComments = sample ? (isLoaded && previewNotes?.key===editorKey(false) ? previewNotes.rows : []) :
    comments.filter(item=>item.edition==null && item.status==="active");
  const localEditor=translation=>sample&&<SampleContributions key={editorKey(translation)} editorKey={editorKey(translation)}
    sample={sample} editionKey={editionKey} member={userId} ready={isLoaded} translation={translation}
    visible={translation===showTranslations} onNotes={setPreviewNotes}/>;
  const heldReplies=isLoaded&&!switched&&!sample&&!trialVotes?suspendedReplies(threads,userId):[];
  function replyAppeal(reply){
    return <div role="status">
      <strong>Yanıtım askıda</strong>{" · "}
      {reply.appeal?.state==="open"&&reply.appeal.end>Date.now()?
      <button onClick={()=>createAppeal(null,reply.id)}>İtiraz et</button>:
      ({sent:"İtirazınız kaydedildi.",expired:"24 saatlik itiraz süresi doldu.",open:"24 saatlik itiraz süresi doldu.",closed:"İtiraz süreci kapalı."}[reply.appeal?.state]||
      <button onClick={()=>loadThreads().catch(()=>{})}>İtiraz durumunu yenile</button>)}
      {reply.appeal?.end&&reply.appeal.state!=="sent"&&<p>Son başvuru · {new Date(reply.appeal.end).toLocaleString("tr-TR",{timeZone:"Europe/Istanbul"})} (Türkiye saati)</p>}
      </div>;
  }
  const suspended=comments.filter(item=>userId && item.user_id===userId && item.status==="suspended");
  const visibleComments =
    expandedPanel === "commentary" ? allComments : allComments.slice(0, 2);
  const confirmation=receipt&&receipt.member===userId&&<p ref={receiptBox} role="status" style={styles.appealBox}>
    Oyunuz kaydedildi. Katkıya yansıyan puan {receipt.score>0?"+":""}{receipt.score}.
    İşlem sonrası kalan hakkınız {receipt.positive} olumlu ve {receipt.negative} olumsuz puan.
  </p>;

  if(!showTranslations&&loadedScope!==viewScope)return <p role="status">Okur alanı yenileniyor…</p>;
  return (
    <main style={styles.page}>
      {isLoaded&&<BookRoom hidden={isFullscreen} sample={!!sample} {...{bookSlug,title,author,userId,sessionId,relations}}/>}
      <section style={styles.container}>
        {!isFullscreen && (
          <>
            <ReaderBook refreshSelection={!sample&&!showTranslations&&commentState==="ready"?()=>refreshVotes(n=>n+1):null} editionKey={editionKey} discussionLink={row=>originDiscussion(row,editionKey,editions,lang,workUrl)} key={JSON.stringify([bookSlug,editionKey,userId])} {...{title,author,bookSlug,languageLabel,editionPanel,sample,published,issues,threads,showTranslations,round}}
              reportItem={(row,r)=>{
                if(sample||trialVotes||switched||!isLoaded)return null;
                const target=cardReportTarget(row,r,userId);
                return target?<CardReport key={JSON.stringify([userId,row.id,r?.id])} target={target} busy={reportBusy} send={reportContent}/>:null;
              }}
              removeItem={(row,r,close)=>removal&&(r||row).user_id===userId&&
                canShowReplyForm(row,{sample,trialVotes,isLoaded,userId,editionKey})?
                <RemoveReaderItem key={JSON.stringify([userId,row.id,r?.id])} main={row.id} reply={r?.id??null} onRemoved={()=>{
                  close();
                  refreshVotes(n=>n+1);
                  if(!r)setComments(list=>list.filter(entry=>entry.id!==row.id));
                  setThreads([]);
                  loadThreads().catch(()=>{});
                  loadComments();
                }}/>:null}
              mainVote={row=>!sample&&!row.edition&&row.status==="active"&&row.id&&!row.id.startsWith("demo")&&(
                trialVotes?<a href="/tr/oy-denemesi" target="_blank" rel="noopener noreferrer">Oy denemesi ↗</a>:
                readerVote(row))}
              threadsReady={threadsReady}
              replyVote={(row,r)=>replyVotes&&Number.isSafeInteger(r.score)&&(
                !sample&&!trialVotes&&isLoaded&&!isSignedIn&&!row.edition&&(!row.origin||row.origin===editionKey)?
                <GuestReaderAction vote id={row.id} edition={editionKey} root={r.root_reply_id||r.id}/>:
                canShowReplyForm(row,{sample,trialVotes,isLoaded,userId,editionKey})?
                readerVote(r,true):null)}
              authorForm={(row,r)=>authorReplies&&userId===row.user_id&&Number.isSafeInteger(r.author_revision)&&
                canShowReplyForm(row,{sample,trialVotes,isLoaded,userId,editionKey})?
                <ReplyAuthor key={r.id} reply={r} onSaved={loadThreads}/>:null}
              retryReplies={threadError?()=>loadThreads().catch(()=>{}):null}
              replyForm={(row,root)=>!sample&&!trialVotes&&isLoaded&&!isSignedIn&&!row.edition&&!root?.withdrawn&&!originDiscussion(row,editionKey,editions,lang,workUrl)?
                <GuestReaderAction id={row.id} edition={editionKey} root={root?.id}/>:
                !root?.withdrawn&&canShowReplyForm(row,{sample,trialVotes,isLoaded,userId,editionKey})?
                <DiscussionReply mediaEnabled={replyMedia} key={JSON.stringify([row.id,root?.id,userId])} rootId={root?.id}
                  allowed={!root||row.user_id===userId||root.user_id===userId} contributionId={row.id} onSaved={loadThreads}/>:null}
              rows={allComments} loading={commentState} media={showMedia&&!trialVotes}
              replyPeople={r=>!sample&&r.user_id&&!r.withdrawn&&r.status!=="suspended"&&<details style={{marginBlock:12}}>
                <summary style={{cursor:"pointer",color:"#115954"}}>Yazar ve Ayrıntılar</summary>
                <p>{r.root_reply_id?"Yanıta yanıt":"Yanıt"} · {r.media==="audio"?"Ses":r.media==="video"?"Görüntü aktarımı":"Yazı"} · {new Date(r.created_at).toLocaleString("tr-TR")}</p>
                <ReaderPeople enabled={relations} key={r.user_id} name={r.profile?.name||"Kevser okuru"} person={r.user_id} trial={trialVotes}/>
                {r.profile?.handle&&<a href={"/@"+encodeURIComponent(r.profile.handle)}>@{r.profile.handle} · Sayfasına git →</a>}
              </details>}
              people={(row,name)=><ReaderPeople enabled={relations} key={userId||"guest"} name={name} person={row.user_id} author={author} credits={credits} edition={editions?.find(e=>e.id===editionKey)} suhufHandle={row.suhufHandle} source={!sample&&row.status!=="suspended"?row.id:null} trial={trialVotes}/>}
              openVote={id=>{setReturnId(id);setExpandedPanel("commentary")}}/>
            {!showTranslations&&heldReplies.length>0&&<details key={JSON.stringify([userId,editionKey])} style={styles.suspendedBox}>
              <summary style={{cursor:"pointer",fontWeight:700}}>Askıya alınan yanıtlarım ({heldReplies.length})</summary>
              <p>Bu yanıtlar okurlara gösterilmez ve genel puana katılmaz.</p>
              {appealMessage&&<p role="status">{appealMessage}</p>}
              {heldReplies.map(reply=><article key={reply.id} style={{borderTop:"1px solid #dec495",paddingBlock:12,overflowWrap:"anywhere"}}>
                <strong dir="auto">{reply.title||(reply.root_reply_id?"Yanıta yanıt":"Yanıt")}</strong>
                {reply.created_at&&<small> · {new Date(reply.created_at).toLocaleString("tr-TR",{timeZone:"Europe/Istanbul"})} (Türkiye saati)</small>}
                <p dir="auto" style={{whiteSpace:"pre-wrap"}}>{reply.content}</p>
                {replyAppeal(reply)}
              </article>)}
            </details>}
          </>
        )}

        <div hidden={isFullscreen||showTranslations}>
          {sample&&<p style={{color:"#fff6e4"}}>Ayrıntılı taslak · Yazı sekmesinde kart görünümünü deneyebilirsiniz. Taslağınız örnek kartlar arasına eklenmez.</p>}
          <ContributionDesk sealUrl={sealUrl} usageVersion={usageVersion} guestCopy={isLoaded&&!userId&&guestCopy?.edition===editionKey?guestCopy:null} clearCopy={setGuestCopy} hidden={isFullscreen||showTranslations} trial={trialVotes||!!sample} slug={bookSlug} onSaved={loadComments} key={JSON.stringify([editionKey,userId,sessionId,bookSlug,trialVotes,!!sample])} {...{editionKey,editions,title,languageLabel}}/></div>
        {!isFullscreen && <BookSections recording={mediaRecording} showTranslations={showTranslations}
          editionId={editions?.find(row=>row.id===editionKey)?.id}/>}
        {sample ? <div hidden={!showTranslations}>{localEditor(true)}</div> : (showTranslations||translationScope===viewScope)&&
          <div hidden={!showTranslations}><BookTranslationDraft key={viewScope} trial={trialVotes} edition={editionKey} storageKey={"kevser-ceviri-taslagi:"+editionKey} title={title} sealUrl={sealUrl} bookSlug={bookSlug}/></div>}
        {showMedia && !isFullscreen && !showTranslations && <p><a href="/tr/oy-denemesi" target="_blank" rel="noopener noreferrer">Örnek oylarla günlük puan hesabını dene ↗</a></p>}
        {showMedia && <MediaContribution onRecording={setMediaRecording} key={editionKey} edition={editionKey} title={title} language={languageLabel} hidden={isFullscreen||showTranslations}
          trial={trialVotes} slug={bookSlug} sealUrl={sealUrl} onSaved={()=>{refreshUsage(v=>v+1);return loadComments()}}/>}
        {!showTranslations && !isFullscreen && <>
          {!sample&&commentState==="ready" && <SelectionProgress onRound={setRound} bookSlug={bookSlug} revision={allComments.length+":"+voteRevision}/>}
          <details ref={publications} style={{background:"#fffdf7",color:"#23443e",padding:18,borderRadius:14,marginBottom:18,scrollMarginTop:120}}>
            <summary style={{cursor:"pointer",fontWeight:700}}>
              Yayımlanmış Katkılar {commentState==="ready" && "("+published.length+")"}
            </summary>
            {commentState==="loading" && <p>Baskılar yükleniyor…</p>}
            {commentState==="error" && <button onClick={loadComments}>Yeniden yükle</button>}
            {commentState==="ready" && !issues.length && !issue && <p>Bu dilde görüntülenebilen yayımlanmış katkı yok.</p>}
            {inviteSignIn&&isLoaded&&!isSignedIn&&<SignInButton mode="modal"><button>Katkılarınızı görmek için giriş yapın</button></SignInButton>}
            {(issues.length>0||issue||onlyMine) && <>
              <div style={{display:"flex",gap:10,flexWrap:"wrap",marginBlock:16}}>
                <select aria-label="Yayımlanan baskı" value={issue} onChange={e=>setIssue(e.target.value)}>
                  <option value="">Tüm baskılar</option>
                  {issue&&!issues.includes(Number(issue))&&<option value={issue}>{issue}. baskı</option>}
                  {choices.map(({number,count})=><option key={number} value={number}>{number}. baskı · {count} katkı</option>)}
                </select>
                <input type="search" aria-label="Yayımlanmış katkılarda ara" placeholder="Katkı sahibi veya metin" value={phrase} onChange={e=>setPhrase(e.target.value)}/>
                {isSignedIn&&<label><input type="checkbox" checked={onlyMine} onChange={e=>setOnlyMine(e.target.checked)}/> Yalnızca benim katkılarım</label>}
                {(issue||phrase||onlyMine)&&<button onClick={()=>{setIssue("");setPhrase("");setOnlyMine(false);setInviteSignIn(false)}}>Filtreleri temizle</button>}
              </div>
              {commentState==="ready"&&<p role="status">{matches.length ? matches.length+" katkı gösteriliyor." : noLocalEntries?"Seçili dilde bu baskılara ait görünür katkı yok. Kitabın diğer dil seçeneklerine bakabilirsiniz.":"Bu seçimle eşleşen görünür katkı yok."}</p>}
            </>}
            {matches.map((item,index)=><article key={item.id}>
              {matches[index-1]?.edition!==item.edition && <h3>{item.edition}. baskı</h3>}
              <p><strong dir="auto">{item.author||"Kevser üyesi"}</strong>{userId&&userId===item.user_id&&" · Sizin katkınız"}</p>
              {Object.hasOwn(mediaLabels,item.type)&&<strong>{mediaLabels[item.type]}</strong>}
              {showMedia&&!trialVotes&&Object.hasOwn(mediaLabels,item.type)&&item.status==="active"&&<ReaderMedia edition={editionKey} entry={item} slug={bookSlug}/>}
              <p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}} dir="auto">{item.content}</p>
              <small>Seçim puanı · {item.score}</small>
            </article>)}
          </details>
        </>}
        {(sample || (!showTranslations && (!expandedPanel || expandedPanel === "commentary"))) && (
          <section hidden={showTranslations||expandedPanel==="discussion"}
            style={
              expandedPanel === "commentary"
                ? styles.panelFullscreen
                : styles.panel
            }
          >
            <div style={styles.panelHeaderDark}>
              <div>
                <h2>Katkılar ve oylama</h2>
                <p style={styles.muted}>
                  {sample?"Bu denemede katkılar yalnızca bu sekmede saklanır.":"Bu alana yalnızca kitabı hesabına eklemiş üyeler yazabilir."}
                </p>
              </div>

              <button
                onClick={() =>
                  setExpandedPanel(
                    expandedPanel === "commentary" ? null : "commentary"
                  )
                }
                style={styles.expandButton}
              >
                {expandedPanel === "commentary"
                  ? "Sayfayı Küçült"
                  : "Sayfayı Büyüt"}
              </button>
            </div>

            {selectedReport && (
              <div style={styles.reportBox}>
                {selectedReport}
                <button
                  onClick={() => setSelectedReport(null)}
                  style={styles.closeButton}
                >
                  kapat
                </button>
              </div>
            )}

            {appealMessage && (
              <div style={styles.appealBox}>
                {appealMessage}
                <button
                  onClick={() => setAppealMessage("")}
                  style={styles.closeButton}
                >
                  kapat
                </button>
              </div>
            )}

            <div
              style={
                expandedPanel === "commentary"
                  ? styles.whiteAreaExpanded
                  : styles.whiteAreaSmall
              }
            >
              {localEditor(false) || <>
              {commentState==="error" && <p>Katkılar yüklenemedi. <button onClick={loadComments}>Tekrar dene</button></p>}
              {!visibleComments.some(c=>c.id===receipt?.id)&&confirmation}
              {returnId&&isSignedIn&&commentState==="ready"&&!allComments.some(c=>c.id===returnId)&&
                <p id="oy-kapali" role="status" tabIndex={-1}>Seçtiğiniz katkı artık oylama listesinde bulunmuyor.</p>}
              {commentState==="ready" && !allComments.length && <p>Şu anda seçim bekleyen katkı yok.</p>}
              {[...suspended,...visibleComments].map((item) => (
                <article key={item.id} id={item.status==="active"?"oy-"+item.id:undefined} tabIndex={-1} style={styles.commentCard}>
                  {item.status==="active"&&receipt?.id===item.id&&confirmation}
                  {isSignedIn&&returnId===item.id&&item.status==="active"&&
                    <p role="status">Seçtiğiniz katkı burada. Oy vermek için yönü ve puanı seçip onaylayın.</p>}
                  {item.status==="suspended" && <strong>Askıya alınan katkım · {item.edition?item.edition+". baskı":"Seçim dışında"}</strong>}
                  <div style={styles.commentTop}>
                    <div>
                      <div style={styles.meta}>
                        {item.user_id || "Kullanıcı"} •{" "}
                        {new Date(item.created_at).toLocaleString("tr-TR")}
                      </div>

                      <div style={styles.commentText}>
                        {Object.hasOwn(mediaLabels,item.type)&&<strong>{mediaLabels[item.type]}</strong>}
                        {showMedia&&!trialVotes&&Object.hasOwn(mediaLabels,item.type)&&item.status==="active"&&<ReaderMedia edition={editionKey} entry={item} slug={bookSlug}/>}
                        {item.status==="suspended"?<p dir="auto">{item.content}</p>:<TranslatedContent contribution={item} listed />}
                      </div>
                    </div>

                    <div style={styles.score}>Net {item.score || 0} · Olumlu +{item.positive || 0} · Olumsuz −{item.negative || 0}</div>
                  </div>

                  {item.status === "suspended" && (
                    <div style={styles.suspendedBox}>
                      <p>{{sent:"İtirazınız kayıtlı. Yönetici kararı bekleniyor.",expired:"24 saatlik itiraz süresi doldu.",
                        closed:"Bu karar için açık bir itiraz süresi bulunmuyor.",
                        open:"İkinci yayıncı onayından itibaren 24 saat içinde itiraz edebilirsiniz."}[item.appeal?.state]||
                        "İtiraz durumu yüklenemedi. Başvuru sırasında yeniden kontrol edilir."}</p>
                      {item.appeal?.end&&item.appeal.state!=="sent"&&<p>Son başvuru · {new Date(item.appeal.end).toLocaleString("tr-TR",{timeZone:"Europe/Istanbul"})} (Türkiye saati)</p>}
                      {trialVotes?<a href="/tr/inceleme-denemesi">İtiraz sürecini dene →</a>:(!item.appeal||item.appeal.state==="open")&&!item.id?.startsWith("demo") && (
                        <button
                          style={styles.appealButton}
                          onClick={() => createAppeal(item.id)}
                        >
                          İtiraz Et
                        </button>
                      )}
                    </div>
                  )}

                  {!item.id?.startsWith("demo") &&
                    item.status !== "suspended" && (
                      <div style={styles.actions}>
                        {trialVotes ? <a href="/tr/oy-denemesi" target="_blank" rel="noopener noreferrer">Örnek katkılarla oylamayı dene ↗</a> : <VoteDialog edition={editionKey} title={title} total={item.score} id={item.id} onSaved={result=>{
                          setReturnId(null);
                          refreshVotes(n=>n+1);
                          setReceipt({...result,id:item.id,member:userId});
                          return loadComments();
                        }} />}
                        {!trialVotes&&isLoaded&&(!item.origin||item.origin===editionKey)&&<DiscussionReply key={userId||"guest"} contributionId={item.id} onSaved={showReply}/>}

                        {trialVotes?<a href="/tr/inceleme-denemesi">Şikâyet sürecini dene →</a>:<button disabled={reportBusy}
                          onClick={() =>
                            reportContent({
                              contribution_id: item.id,
                            })
                          }
                          style={styles.redButton}
                        >
                          Yayıncı Havuzuna Şikayet Olarak İlet
                        </button>}
                      </div>
                    )}
                </article>
              ))}

              {!switched&&<div key={draftScope} id="katki-yaz" style={styles.writeBox}>
                <div style={styles.writeTop}>
                  <strong>Kısa yorum ve eski taslaklar</strong>
                  <span>{content.length} / {maxChars}</span>
                </div>
                  <label>{passage?"Katkı türü":"Taslak türü"} <select disabled={sending} value={kind} onChange={e=>setKind(e.target.value)}>
                    {kinds.map(k=><option key={k}>{k}</option>)}
                  </select></label>
                  <label> Katkının dili <select disabled={sending||loadingLanguage} value={commentLanguage}
                    onChange={e=>chooseLanguage({scope:viewScope,value:e.target.value})}>
                    {commentLanguages.map(name=><option key={name}>{name}</option>)}
                  </select></label>
                  {!passage&&kind!=="Yorum"&&<p>Tür taslağa kaydedilir. Gönderide yalnızca yazdığınız metin görünür.</p>}
                {passage&&<fieldset disabled={sending} style={{minWidth:0,border:"1px solid #d7cebb",borderRadius:12,marginBlock:12}}>
                  <legend>Okuma sayfasından · {title}</legend>
                  <p>{passage.section} · {languageLabel}</p>
                  {passage.quote&&<><blockquote dir="auto" style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",maxHeight:180,overflowY:"auto"}}>{passage.quote}</blockquote>
                    <details><summary>Alıntıyı kısalt</summary>
                      <textarea aria-label="Alıntı" rows={5} dir="auto" style={{width:"100%"}} maxLength={4000}
                        value={passage.quote} onChange={e=>setPassage({...passage,quote:e.target.value})}/>
                    </details>
                    <button onClick={()=>setPassage({...passage,quote:""})}>Alıntıyı kaldır</button>{" "}</>}
                  <button onClick={()=>setPassage(null)}>Bölüm bilgisini ve alıntıyı kaldır</button>
                  <p>Bölüm bilgisi ve varsa alıntı, yazınızla birlikte yayımlanır.</p>
                </fieldset>}

                <textarea
                  disabled={sending} maxLength={maxChars}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Kitap hakkında yorum, şerh veya tahlilinizi yazın..."
                  style={styles.bigTextarea}
                />

                {(passage||kind!=="Yorum")&&<details><summary>Gönderilecek metni gör</summary><p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{content}</p></details>}
                {isLoaded&&!switched&&<CommentFile busy={sending}
                  draft={{edition:editionKey,text:commentText,passage,kind,language:loadingLanguage?undefined:commentLanguage}}
                  restore={row=>{chooseLanguage(row.language?{scope:viewScope,value:row.language}:null);setCommentText(row.text);setPassage(row.passage);setKind(row.kind);setSendStatus("");setNeedsSeal(false)}}/>}
                {isLoaded&&userId&&!switched&&<CommentDrafts member={userId} busy={sending}
                  draft={{edition:editionKey,text:commentText,passage,kind,language:loadingLanguage?undefined:commentLanguage}}
                  restore={row=>{chooseLanguage(row.language?{scope:viewScope,value:row.language}:null);setCommentText(row.text);setPassage(row.passage);setKind(row.kind);setSendStatus("");setNeedsSeal(false)}}/>}
                {isLoaded&&!switched&&<>
                  <p>{userId?"Uzun yazılar için metninizi ve varsa alıntıyı sayfalı yazı formuna kopyalayabilirsiniz. Mevcut taslak değişmez.":"Misafir olarak alıntınızı ve yazınızı sayfalı formda deneyebilirsiniz. Kopya kaydedilmez. Giriş yapmadan önce metninizi indirin."}</p>
                  <button type="button" style={styles.blackButton} disabled={loadingLanguage||sending||(!commentText.trim()&&!passage?.quote?.trim())} onClick={transferDraft}>Yazı formuna kopyala</button>
                </>}
                {content.length>maxChars&&<p>Kısa yorum alanının sınırı aşıldı. Uzun yazı formundan devam edebilirsiniz.</p>}
                <p role="status">{sendStatus}</p>
                {trialVotes ? <p>Önizlemede katkı ve yanıt gönderimi kapalı. Taslağınızı indirip başka bir cihazda aynı baskıda açabilirsiniz.</p> : isLoaded && !isSignedIn ? <SignInButton mode="modal">
                  <button style={styles.blackButton}>Katkı göndermek için giriş yap</button>
                </SignInButton> : <>
                  <p>Katkı için bu eserin mührü gerekir.</p>
                  <SealReturn member={userId} sessionId={sessionId} slug={bookSlug} url={sealUrl} required={needsSeal}
                    busy={sending} setRequired={setNeedsSeal} setMessage={setSendStatus}/>
                  <button disabled={!isLoaded || loadingLanguage || sending || !commentText.trim() || content.length>maxChars} onClick={sendComment} style={styles.blackButton}>
                    {sending?"Gönderiliyor…":needsSeal?"Gönderimi yeniden dene":"Gönder"}
                  </button>
                </>}
              </div>}
              </>}
            </div>
          </section>
        )}

        {!showTranslations && (!expandedPanel || expandedPanel === "discussion") && (
          <section
            style={
              expandedPanel === "discussion"
                ? styles.discussionFullscreen
                : styles.discussionPanel
            }
          >
            <div style={styles.panelHeaderGreen}>
              <div>
                <h2>Tartışma Alanı</h2>
                {appealMessage&&<p role="status">{appealMessage}</p>}
                {selectedReport&&<p role="status">{selectedReport}</p>}
                <p style={styles.muted}>
                  Tartışma başlatılan yorumlar burada başlığa dönüşür.
                </p>
              </div>

              <button
                onClick={() =>
                  setExpandedPanel(
                    expandedPanel === "discussion" ? null : "discussion"
                  )
                }
                style={styles.expandButton}
              >
                {expandedPanel === "discussion"
                  ? "Sayfayı Küçült"
                  : "Sayfayı Büyüt"}
              </button>
            </div>

            <div
              style={
                expandedPanel === "discussion"
                  ? styles.whiteAreaExpanded
                  : styles.whiteAreaSmall
              }
            >
              {threads.length === 0 && (
                <p style={styles.noVote}>Henüz tartışma başlığı yok.</p>
              )}

              {threads.map((thread) => {
                const isOpen = openThread === thread.id;

                return (
                  <article key={thread.id} id={"thread-"+thread.id} style={styles.commentCard}>
                    <div style={styles.commentTop}>
                      <div>
                        <div style={styles.threadLabel}>
                          ★ Tartışmaya Taşınan Yorum
                        </div>

                        <div style={styles.meta}>
                          Yorum sahibi:{" "}
                          <button
                            onClick={() =>
                              setSelectedUser(thread.contributions?.user_id)
                            }
                            style={styles.linkButton}
                          >
                            {thread.contributions?.user_id || "Kullanıcı"}
                          </button>
                        </div>

                        <div style={styles.meta}>
                          Tartışmayı başlatan:{" "}
                          <button
                            onClick={() => setSelectedUser(thread.started_by)}
                            style={styles.linkButton}
                          >
                            {thread.started_by || "Kullanıcı"}
                          </button>{" "}
                          • {new Date(thread.created_at).toLocaleString("tr-TR")}
                        </div>
                      </div>

                      <button
                        onClick={() => setOpenThread(isOpen ? null : thread.id)}
                        style={styles.plusButton}
                      >
                        {isOpen ? "−" : "+"}
                      </button>
                    </div>

                    <p style={styles.commentText}>
                      {thread.contributions?.content}
                    </p>

                    {selectedUser && (
                      <div style={styles.friendBox}>
                        <ReaderPeople enabled={relations} key={selectedUser} name={allComments.find(r=>r.user_id===selectedUser)?.author||"Kevser okuru"} person={selectedUser} rows={allComments} trial={trialVotes}/>
                        <button onClick={()=>setSelectedUser(null)} style={styles.closeButton}>Kapat</button>
                      </div>
                    )}

                    {isOpen && (
                      <div style={styles.threadBox}>
                        {!trialVotes&&isLoaded&&<DiscussionReply key={userId||"guest"} contributionId={thread.contribution_id} onSaved={showReply}/>}
                        {thread.discussion_replies?.filter(reply=>reply.status!=="suspended"||userId&&reply.user_id===userId).map((reply) => (
                          <div key={reply.id} style={styles.reply}>
                            <div style={styles.commentTop}>
                              <div style={styles.meta}>
                                <button
                                  onClick={() => setSelectedUser(reply.user_id)}
                                  style={styles.linkButton}
                                >
                                  {reply.user_id || "Kullanıcı"}
                                </button>{" "}
                                •{" "}
                                {new Date(reply.created_at).toLocaleString(
                                  "tr-TR"
                                )}
                              </div>

                              {trialVotes?<a href="/tr/inceleme-denemesi?tur=yanit">Yanıt şikâyeti denemesi</a>:reply.status==="suspended"?
                              replyAppeal(reply):<button disabled={reportBusy}
                                onClick={() =>
                                  reportContent({
                                    reply_id: reply.id,
                                  })
                                }
                                style={styles.xButton}
                              >
                                Yanıtı şikâyet et
                              </button>}
                            </div>

                            <p>{reply.content}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {!showTranslations && !isFullscreen && (
          <section hidden={showTranslations} style={styles.recentBox}>
            <div style={styles.eyebrow}>Son Katkılar</div>
            <h2>Son 7 Katkı</h2>

            {[...allComments].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).slice(0, 7).map((item) => (
              <article key={item.id} style={styles.recentItem}>
                <div style={styles.meta}>
                  {item.type || "commentary"} • {item.user_id || "Kullanıcı"} •{" "}
                  {new Date(item.created_at).toLocaleString("tr-TR")}
                </div>

                <div style={styles.commentText}>
                  {sample?<p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{item.content}</p>:<TranslatedContent contribution={item} listed />}
                </div>
              </article>
            ))}
          </section>
        )}
      </section>

      {isFullscreen && (
        <FloatingScrollButtons onTop={scrollTop} onBottom={scrollBottom} />
      )}
    </main>
  );
}

function PaperPage({ title, children }) {
  return (
    <article style={styles.paper}>
      <div style={styles.paperTitle}>{title}</div>
      <div style={styles.paperBody}>{children}</div>
    </article>
  );
}

function FloatingScrollButtons({ onTop, onBottom }) {
  return (
    <div style={styles.floatButtons}>
      <button onClick={onTop} style={styles.floatButton}>
        ↑
      </button>
      <button onClick={onBottom} style={styles.floatButton}>
        ↓
      </button>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#091722",
    color: "white",
    padding: "clamp(12px,4vw,46px)",
  },
  container: {
    maxWidth: "1480px",
    margin: "0 auto",
  },
  header: {
    border: "1px solid #333",
    borderRadius: "28px",
    padding: "28px",
    background: "#111",
    marginBottom: "32px",
  },
  eyebrow: {
    color: "#f5b400",
    letterSpacing: "4px",
    textTransform: "uppercase",
    fontSize: "13px",
  },
  title: {
    fontSize: "42px",
    marginTop: "12px",
  },
  muted: {
    color: "#aaa",
    lineHeight: "1.7",
  },
  bookGrid: {
    display: "grid",
    gridTemplateColumns: "0.85fr 0.9fr 1.15fr 0.9fr 0.85fr",
    gap: "18px",
  },
  paper: {
    minHeight: "520px",
    borderRadius: "20px",
    border: "1px solid #333",
    background: "#f4ead7",
    color: "#24180d",
    padding: "20px",
  },
  paperTitle: {
    borderBottom: "1px solid rgba(0,0,0,0.15)",
    paddingBottom: "12px",
    color: "#7a521d",
    fontWeight: "bold",
    fontSize: "13px",
    letterSpacing: "2px",
  },
  paperBody: {
    marginTop: "18px",
    fontFamily: "Georgia, serif",
    lineHeight: "1.8",
  },
  coverWrap: {
    height: "520px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  cover: {
    height: "100%",
    width: "100%",
    maxWidth: "330px",
    borderRadius: "28px",
    border: "1px solid #8a6a12",
    background: "linear-gradient(135deg, #3b230f, #090909)",
    padding: "28px",
  },
  coverInner: {
    height: "100%",
    border: "1px solid rgba(245,180,0,0.25)",
    borderRadius: "20px",
    padding: "24px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    textAlign: "center",
  },
  coverSmall: {
    color: "#d6b15d",
    letterSpacing: "4px",
    textTransform: "uppercase",
    fontSize: "11px",
  },
  coverLine: {
    height: "1px",
    width: "80px",
    background: "#d6b15d",
    margin: "0 auto",
  },
  coverTitle: {
    fontFamily: "Georgia, serif",
    fontSize: "48px",
    color: "#f8df9b",
  },
  coverAuthor: {
    fontSize: "20px",
    marginTop: "20px",
  },
  panel: {
    border: "1px solid #333",
    borderRadius: "28px",
    padding: "20px",
    background: "#111",
    marginTop: "32px",
  },
  panelFullscreen: {
    border: "1px solid #333",
    borderRadius: "28px",
    padding: "20px",
    background: "#111",
    minHeight: "100vh",
  },
  discussionPanel: {
    border: "1px solid rgba(16,185,129,0.25)",
    borderRadius: "28px",
    padding: "20px",
    background: "rgba(16,185,129,0.08)",
    marginTop: "32px",
  },
  discussionFullscreen: {
    border: "1px solid rgba(16,185,129,0.25)",
    borderRadius: "28px",
    padding: "20px",
    background: "rgba(16,185,129,0.08)",
    minHeight: "100vh",
  },
  panelHeaderDark: {
    borderRadius: "20px",
    padding: "24px",
    background: "#1f1f1f",
    display: "flex",
    justifyContent: "space-between",
    gap: "20px",
  },
  panelHeaderGreen: {
    borderRadius: "20px",
    padding: "24px",
    background: "#04251b",
    display: "flex",
    justifyContent: "space-between",
    gap: "20px",
  },
  expandButton: {
    border: "1px solid #2563eb",
    color: "#60a5fa",
    background: "transparent",
    borderRadius: "12px",
    padding: "10px 14px",
    cursor: "pointer",
    height: "fit-content",
  },
  whiteAreaSmall: {
    marginTop: "16px",
    background: "white",
    color: "black",
    borderRadius: "20px",
    padding: "20px",
    maxHeight: "620px",
      overflow: "auto",
  },
  whiteAreaExpanded: {
    marginTop: "16px",
    background: "white",
    color: "black",
    borderRadius: "20px",
    padding: "20px",
    minHeight: "850px",
  },
  commentCard: {
    border: "1px solid #ddd",
    borderRadius: "18px",
    padding: "18px",
    background: "#fffaf0",
    marginBottom: "14px",
  },
  commentTop: {
    display: "flex",
    justifyContent: "space-between",
    gap: "14px",
    alignItems: "flex-start",
  },
  meta: {
    fontSize: "13px",
    color: "#666",
  },
  commentText: {
    marginTop: "10px",
    lineHeight: "1.7",
  },
  score: {
    border: "1px solid #ddd",
    borderRadius: "12px",
    background: "white",
    padding: "8px 10px",
    fontSize: "12px",
    fontWeight: "bold",
    whiteSpace: "nowrap",
  },
  actions: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
    marginTop: "18px",
  },
  smallButton: {
    border: "1px solid #ddd",
    background: "white",
    borderRadius: "10px",
    padding: "8px 10px",
    cursor: "pointer",
  },
  greenButton: {
    border: "none",
    background: "#064e3b",
    color: "white",
    borderRadius: "10px",
    padding: "8px 10px",
    cursor: "pointer",
  },
  redButton: {
    border: "1px solid #fca5a5",
    background: "white",
    color: "#b91c1c",
    borderRadius: "10px",
    padding: "8px 10px",
    cursor: "pointer",
  },
  appealButton: {
    border: "none",
    background: "#7a4d12",
    color: "white",
    borderRadius: "10px",
    padding: "10px 14px",
    cursor: "pointer",
    fontWeight: "bold",
  },
  writeBox: {
    border: "1px solid #ddd",
    borderRadius: "18px",
    background: "white",
    padding: "18px",
    marginTop: "22px",
  },
  writeTop: {
    display: "flex",
    justifyContent: "space-between",
    gap: "12px",
    fontSize: "13px",
  },
  bigTextarea: {
    width: "100%",
    height: "220px",
    border: "1px solid #ddd",
    borderRadius: "12px",
    padding: "14px",
    marginTop: "12px",
    boxSizing: "border-box",
  },
  blackButton: {
    marginTop: "12px",
    background: "black",
    color: "white",
    border: "none",
    borderRadius: "12px",
    padding: "12px 18px",
    cursor: "pointer",
  },
  plusButton: {
    width: "38px",
    height: "38px",
    borderRadius: "999px",
    border: "1px solid #047857",
    color: "#047857",
    background: "white",
    fontSize: "22px",
    cursor: "pointer",
  },
  linkButton: {
    border: "none",
    background: "transparent",
    color: "#1d4ed8",
    fontWeight: "bold",
    cursor: "pointer",
  },
  friendBox: {
    border: "1px solid #bfdbfe",
    background: "#eff6ff",
    color: "#1e3a8a",
    borderRadius: "12px",
    padding: "12px",
    marginTop: "12px",
  },
  reportBox: {
    border: "1px solid #fecaca",
    background: "#fef2f2",
    color: "#991b1b",
    borderRadius: "12px",
    padding: "12px",
    marginTop: "12px",
  },
  appealBox: {
    border: "1px solid #facc15",
    background: "#fefce8",
    color: "#713f12",
    borderRadius: "12px",
    padding: "12px",
    marginTop: "12px",
  },
  suspendedBox: {
    border: "1px solid #facc15",
    background: "#fefce8",
    color: "#713f12",
    borderRadius: "12px",
    padding: "14px",
    marginTop: "14px",
  },
  inlineAction: {
    border: "none",
    background: "transparent",
    textDecoration: "underline",
    fontWeight: "bold",
    cursor: "pointer",
  },
  closeButton: {
    marginLeft: "14px",
    border: "none",
    background: "transparent",
    color: "#555",
    cursor: "pointer",
  },
  threadBox: {
    border: "1px solid #ddd",
    borderRadius: "18px",
    background: "white",
    padding: "16px",
    marginTop: "18px",
  },
  reply: {
    border: "1px solid #ddd",
    borderRadius: "14px",
    background: "#f9fafb",
    padding: "14px",
    marginBottom: "10px",
  },
  xButton: {
    border: "1px solid #fca5a5",
    color: "#dc2626",
    background: "white",
    borderRadius: "999px",
    padding: "4px 8px",
    cursor: "pointer",
    fontWeight: "bold",
  },
  recentBox: {
    border: "1px solid #333",
    borderRadius: "28px",
    background: "#111",
    padding: "28px",
    marginTop: "48px",
  },
  recentItem: {
    border: "1px solid #333",
    borderRadius: "16px",
    padding: "16px",
    background: "black",
    marginTop: "12px",
  },
  threadLabel: {
    color: "#a16207",
    fontWeight: "bold",
    fontSize: "14px",
  },
  noVote: {
    margin: 0,
    color: "#6f604c",
  },
  floatButtons: {
    position: "fixed",
    right: "24px",
    bottom: "24px",
    zIndex: 50,
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  floatButton: {
    width: "48px",
    height: "48px",
    borderRadius: "999px",
    border: "1px solid #333",
    background: "black",
    color: "white",
    fontSize: "22px",
    cursor: "pointer",
  },
};
