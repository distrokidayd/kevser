"use client";
import {cardWindow,currentWindow,shiftCards,swipeDirection} from "../lib/readerCarousel.mjs";
import {cardPreview} from "../lib/cardPreview.mjs";
import {editionShelf,exampleSelection} from "../lib/editionShelf.mjs";
import {findContribution,validAnchor} from "../lib/readerLinks.mjs";
import {useState,useRef,useEffect,useLayoutEffect} from "react";
import {sectionLabel} from "../lib/writtenDrafts.mjs";
import {rankedReplies,groupSeries,currentReaderView,readerSnapshot} from "../lib/readerReplies.mjs";
import {linkedSummary,scoreSummary,replyPoints,scoreExplanation} from "../lib/scoreSummary.mjs";
import VoteHistory from "./VoteHistory";
import ReaderMedia from "./ReaderMedia";
import {useLanguage} from "../context/LanguageContext";
import {languageNames} from "../lib/classicLabels";
import {replyReading,sourceLabel} from "../lib/readingLanguage.mjs";
import TranslatedContent from "./TranslatedContent";
import s from "./readerBook.module.css";

function ReplyBody({reply,contributionId,excerpt=false}){
  const {readingLanguage,loadingLanguage}=useLanguage();
  const {source,to,text}=replyReading(reply,contributionId,loadingLanguage?null:readingLanguage,languageNames);
  const [original,setOriginal]=useState(null);
  const translated=!!text&&original!==to;
  const body=(translated?text:reply.content)||"";
  const chars=excerpt?Array.from(body.slice(0,362)):null;
  return <>
    {text&&<small>
      {translated?sourceLabel(source)+" · "+readingLanguage:"Özgün metin"}{" "}
      <button type="button" onClick={()=>setOriginal(translated?to:null)}>
        {translated?"Özgün metni göster":"Çeviriyi göster"}
      </button>
    </small>}
    <p dir="auto" lang={(translated?to:source)||undefined} style={{whiteSpace:"pre-wrap"}}>{chars?.length>180?chars.slice(0,180).join("")+"…":body}</p>
  </>;
}

function CardBody({heading,copy,player}){
  return <>
      <h3 dir="auto">{heading}</h3>
      {player}
      {copy&&<p dir="auto" className={player?s.caption:s.excerpt}>{copy}</p>}
  </>;
}

export function WrittenCard({preview,onExpand}){
  return <article className={s.card} style={{maxWidth:365,margin:"20px auto"}}>
    <div className={s.line}><span>{preview.kind}</span><b>Taslak</b></div>
    <div className={s.by}><strong>Siz</strong></div>
    <CardBody {...preview}/>
    <div className={s.foot}><span>Yayımlanmadı</span>
      <button type="button" onClick={onExpand}>⛶　Sayfayı büyüt</button>
    </div>
  </article>
}

export function Cover({title,author,number,tone}){
  return <span className={s.cover} style={{"--tone":tone||"#782317"}}>
    <strong>{title}</strong><span aria-hidden="true">✥</span><i>{author}</i>
    <small>{number}. BASKI</small>
  </span>
}

function ReplyPlayer({item}){
 if(!item.media)return null;
 const Player=item.media==="audio"?"audio":"video";
 return <Player controls playsInline preload="none" style={{width:"100%",maxHeight:480}} src={"/api/reply-media?id="+encodeURIComponent(item.id)}/>;
}
export default function ReaderBook({refreshSelection,editionKey,discussionLink=()=>null,title,author,bookSlug,languageLabel,editionPanel,sample,rows,published,issues,threads,threadsReady=true,media,loading,openVote,mainVote,round,showTranslations,people,replyPeople,reportItem,removeItem,replyForm,authorForm,replyVote,retryReplies}){
  const [windowState,move]=useState(null),[snapshot,setView]=useState(null);
  const view=sample?snapshot:currentReaderView(snapshot,rows,published);
  const dialog=useRef(null),start=useRef(null),anchor=useRef(null);
  const returnTarget=useRef(null);
  useLayoutEffect(()=>{
    const panel=dialog.current;
    if(!snapshot||!panel?.open)return;
    const key=returnTarget.current;
    returnTarget.current=null;
    const trigger=key&&Array.from(panel.querySelectorAll("[data-reader-trigger]"))
      .find(node=>node.dataset.readerTrigger===key);
    (trigger||panel.querySelector("button"))?.focus({preventScroll:true});
    if(trigger)trigger.scrollIntoView({block:"center"});
  },[snapshot]);
  const total=rows.length;
  const [qualified,changeQualified]=useState(39);
  const selection=sample?exampleSelection(qualified):round;
  const {archive,current,progress}=editionShelf(selection,sample?[]:published);
  const {from,end}=currentWindow(windowState,total,current);
  const cover={title,author,tone:sample?.[4]};
  function turn(dir){move(previous=>shiftCards(currentWindow(previous,total,current),dir))}
  function open(state){
    dialog.current.parentElement.querySelectorAll("audio,video").forEach(player=>player.pause());
    setView(sample?state:readerSnapshot(state));if(!dialog.current.open)dialog.current.showModal();dialog.current.scrollTop=0}
  function close(){dialog.current.close();setView(null)}
  const restored=useRef("");
  useEffect(()=>{
    if(sample||showTranslations||loading!=="ready")return;
    function reveal(){
      const key=location.search+location.hash;
      if(restored.current===key)return;
      restored.current=key;
      const target=findContribution(location.hash,location.search,rows,published);
      if(!target)return;
      if(target.offset!==undefined)move(cardWindow(total,current,target.offset));
      const root=new URLSearchParams(location.search).get("yanit");
      if(target.row&&!target.row.edition&&validAnchor(root)){
        open({answer:{id:root},parent:target,title:"Yanıt"});
      }else open(target);
    }
    reveal();
    window.addEventListener("hashchange",reveal);
    return ()=>window.removeEventListener("hashchange",reveal);
  },[sample,showTranslations,loading,rows,published,current,total]);
  function countLabel(row){
    if(discussionLink(row)){
      const totals=linkedSummary(row);
      return totals?totals.count+" yanıt · kaynak baskıda":"Yanıtlar kaynak baskıda";
    }
    return retryReplies?"Yanıt sayısı alınamadı":replies(row).length+" yanıt";
  }
  function scores(row){
    const {main,display}=scoreSummary(row.score,retryReplies?[]:rankedReplies(threads,row.id));
    return <span style={{display:"flex",flexWrap:"wrap",gap:5}}>
      <strong style={{color:"#1c4681",background:"#e4eeff",padding:"4px 7px",borderRadius:5}}>{row.edition?"Seçim puanı":"Asıl puan"} {main}</strong>
      <strong style={{color:"#075338",background:"#daf1e6",padding:"4px 7px",borderRadius:5}}>{row.edition?"Görünür yanıtlarla genel puan":"Genel puan"} {discussionLink(row)?(linkedSummary(row)?.display??"kaynak baskıda"):retryReplies?"…":display}</strong>
    </span>;
  }
  function explain(row){
    const main=Number(row.score??0);
    const delta=discussionLink(row)?(linkedSummary(row)?row.linkedTotals.delta:null):
      retryReplies?null:scoreSummary(main,rankedReplies(threads,row.id)).overall-main;
    return <details key={row.id} style={{marginBlock:12}}>
      <summary style={{cursor:"pointer",color:"#075338"}}>Puan nasıl hesaplandı?</summary>
      {scoreExplanation(main,delta,sample?null:progress,row.edition).map((line,i)=><p key={i}>{line}</p>)}
    </details>;
  }
  function replyBadges(item){
    const {direct,thread}=replyPoints(item,!!retryReplies);
    return <span style={{display:"flex",flexWrap:"wrap",gap:5,marginBlock:8}}>
      {!item.withdrawn&&<strong style={{background:"#e4eeff",color:"#1c4681",borderRadius:5,padding:"4px 7px"}}>Yanıt puanı {direct}</strong>}
      <strong style={{background:"#daf1e6",color:"#075338",borderRadius:5,padding:"4px 7px"}}>Yanıt genel puanı {thread}</strong>
    </span>;
  }
  function replies(row){return groupSeries(rankedReplies(threads,row.id))}
  function file(row,compact=false){return media&&["video","audio","image"].includes(row.type)?<ReaderMedia edition={row.edition?undefined:editionKey} compact={compact} entry={row} slug={bookSlug}/>:null}
  function info(row){
    const {heading,copy}=cardPreview(row);
    return {name:row.author||(sample?"Siz":"Kevser okuru"),heading,copy,kind:row.category||({video:"Görüntü aktarımı",audio:"Ses",image:"Görsel",commentary:"Yazı"})[row.type]||row.type||"Yazı"}
  }
  function card(row,i){
    const {name,heading,kind,copy}=info(row);
    const player=file(row,true);
    return <article className={s.card} key={row.id}>
      <div className={s.line}><span>{i+1}　·　{kind}</span>{scores(row)}</div>
      <div className={s.by}><strong>{name}</strong>　{row.created_at&&new Date(row.created_at).toLocaleDateString("tr-TR",{timeZone:"Europe/Istanbul"})}</div>
      {!sample&&row.type==="commentary"?
        <TranslatedContent contribution={row} renderCard={text=><CardBody {...cardPreview(row,text)}/>}/>:
        <CardBody {...{heading,copy,player}}/>}
      <div className={s.foot}><span>{countLabel(row)}</span><button data-reader-trigger={"row-"+row.id} onClick={()=>open({row,parent:view?.list?view:null})}>⛶　Sayfayı büyüt</button></div>
    </article>
  }
  const row=view?.row;
  const requestedReply=view?.answer?.id;
  const answer=requestedReply&&replies(view.parent.row).find(r=>
    r.id===requestedReply||r.series.some(child=>child.id===requestedReply));
  const childTarget=useRef(null);
  useLayoutEffect(()=>{
    if(!dialog.current?.open||!childTarget.current)return;
    childTarget.current.focus({preventScroll:true});
    childTarget.current.scrollIntoView({block:"center"});
  },[requestedReply,answer?.id]);
  return <div className={s.root}>
    <div className={s.hero}>
      <div><small>OKUR ALANI　 /　 KEVSER</small><h1>{title}</h1><em>{author}</em><p>{languageLabel}</p></div>
      {editionPanel&&<div className={s.actions}>{editionPanel}</div>}
    </div>
    {!showTranslations&&<>
      <div className={s.bar}><h2>{sample?"Örnek katkılarım":current+". baskı için katkılar"}</h2>
        {!!total&&<div><button aria-label="Önceki katkılar" disabled={total<=3} onClick={()=>turn(-1)}>←</button>
          <span aria-live="polite" aria-atomic="true" aria-label={total+" katkıdan "+(from+1)+"–"+end+" arası"}>{total}/{from?from+"–":""}{end}</span>
          <button aria-label="Sonraki katkılar" disabled={total<=3} onClick={()=>turn(1)}>→</button>
          <button onClick={()=>open({list:rows,title:"Tüm katkılar"})}>Tümünü gör</button></div>}
      </div>
      <div className={s.cards} role="region" aria-label="Katkı kartları"
        tabIndex={total>3?0:undefined}
        onKeyDown={e=>{
          if(e.target!==e.currentTarget||e.altKey||e.metaKey||e.ctrlKey)return;
          if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
            e.preventDefault();turn(e.key==="ArrowRight"?1:-1);
          }
        }}
        onTouchStart={e=>{
          const control=e.target.closest("video,audio,button,a,input,textarea,select,[role=slider]");
          start.current=!control&&e.touches.length===1?e.touches[0]:null;
        }}
        onTouchCancel={()=>{start.current=null}}
        onTouchEnd={e=>{
          const direction=swipeDirection(start.current,e.changedTouches[0]);
          start.current=null;
          if(!e.touches.length&&direction)turn(direction);
        }}>
        <Cover {...cover} number={current-1}/>
        {rows.slice(from,end).map((r,i)=>card(r,from+i))}
        {!total&&<div className={s.empty}><h2>{loading==="loading"?"Katkılar yükleniyor":loading==="error"?"Katkılar yüklenemedi":"İlk katkını paylaş"}</h2>
          <p>Bir bölümü yorumla, bir şerh yaz veya kendi incelemeni hazırla.</p>
          <a href="#katki-yaz">Katkı yaz →</a></div>}
      </div>
      <h2>{title} · Baskılar</h2>
      <div className={s.editions}>
        {archive.map(({number,date,list})=>
          <button key={number} onClick={()=>open({list,title:number+". baskı"})}>
            <Cover {...cover} number={number}/>
            <span>Yayımlandı{date&&<> · {new Date(date).toLocaleDateString("tr-TR",{timeZone:"Europe/Istanbul"})}</>}<br/>
              {list.length?<>{list.length} katkı<br/>Tümünü gör →</>:"Bu dilde katkı yok"}</span>
          </button>)}
        <button className={s.next} onClick={()=>{open({guide:true});refreshSelection?.()}}><Cover {...cover} number={current}/>
          <span><strong>{sample?"2. baskı · Seçim örneği":current+". baskı hazırlanıyor"}</strong>
          {progress&&<><progress aria-label={sample?"Örnek seçim ilerlemesi":"Baskı için toplanan katkılar"} value={Math.min(progress.waiting,progress.threshold)} max={progress.threshold}/>{progress.waiting} / {progress.threshold} {selection?.minimumMain!=null?"nitelikli":"özgün"} katkı<br/>
            {progress.remaining?progress.remaining+(selection?.minimumMain!=null?" nitelikli katkı daha gerekiyor":" katkı daha gerekiyor"):"Seçim eşiğine ulaşıldı"}<br/></>}
          Bu baskı nasıl hazırlanır? →</span></button>
      </div>
    </>}
    <dialog className={s.popup} ref={dialog} onClose={event=>{if(event.target===event.currentTarget&&!event.currentTarget.open)setView(null)}}>
      <div className={s.line} style={{position:"sticky",top:0,zIndex:3,background:"#fffaf0",paddingBlock:8}}><b>{title} · {view?.title||author}</b>
        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
        {view?.parent&&<button type="button" onClick={()=>{
          returnTarget.current=view.details?"details":view.answer?"reply-"+(answer?.id||view.answer.id):"row-"+view.row?.id;
          open(view.parent);
        }}>{view.details||view.answer?"← Yoruma dön":"← Listeye dön"}</button>}
        <button type="button" onClick={close}>Sayfayı küçült　×</button></div></div>
      {view?.answer&&!answer&&(retryReplies?<button onClick={retryReplies}>Yanıtları yeniden yükle</button>:
        <p role="status">{threadsReady?"Yanıt artık görüntülenemiyor.":"Yanıt yükleniyor…"}</p>)}
      {answer&&<article className={s.read} style={{overflowWrap:"anywhere"}}>
        <div className={s.line}><strong>Asıl yorum</strong>{scores(view.parent.row)}</div>
        <details key={answer.id}><summary style={{cursor:"pointer"}}>＋ Asıl yorumu göster</summary>
          <h2>{info(view.parent.row).heading}</h2>
          {file(view.parent.row)}<p>{view.parent.row.content}</p>
        </details>
        {answer.withdrawn?<p>Bu diziye yeni yanıt eklenemez. Genel puan yalnızca kalan yanıtları kapsar.</p>:replyPeople?.(answer)}
        <small>{new Date(answer.created_at).toLocaleString("tr-TR")}</small>
        {replyBadges(answer)}
        {answer.title&&<h3 dir="auto">{answer.title}</h3>}{answer.summary&&<em dir="auto">{answer.summary}</em>}
        <ReplyBody key={answer.id} reply={answer} contributionId={view.parent.row.id}/>
        {!answer.withdrawn&&<div className={s.line}>{replyForm?.(view.parent.row,answer)} {replyVote?.(view.parent.row,answer)}</div>}
        <ReplyPlayer item={answer}/>
        {answer.author_answer&&<><h3>Katkı sahibinin karşılığı</h3><p>{answer.author_answer}</p></>}
        {answer.author_nomination&&<p>Katkı sahibi bu yanıtı sonraki baskıya önerdi.</p>}
        {removeItem?.(view.parent.row,answer,close)}
        {reportItem?.(view.parent.row,answer)}
        {retryReplies&&<p role="alert">Güncel puan yüklenemedi. <button onClick={retryReplies}>Tekrar dene</button></p>}
        {authorForm?.(view.parent.row,answer)}
        {answer.series.length>0&&<section><h3>Yanıt dizisi ({answer.series.length})</h3>
          {answer.series.map((child,index)=><article key={child.id} tabIndex={-1}
            ref={child.id===requestedReply?childTarget:null}
            style={{borderLeft:"2px solid #d5af6b",paddingLeft:18,marginBlock:20}}>
            {replyPeople?.(child)}
            <small>Yanıt {index+1} · {child.user_id===view.parent.row.user_id?"Yorum sahibi":"Yanıt sahibi"} · {new Date(child.created_at).toLocaleString("tr-TR")} · Yanıt puanı {replyPoints(child,!!retryReplies).direct}</small>
            {child.title&&<h4 dir="auto">{child.title}</h4>}{child.summary&&<em dir="auto">{child.summary}</em>}
            <ReplyBody reply={child} contributionId={view.parent.row.id}/>
            <ReplyPlayer item={child}/>
            {!answer.withdrawn&&replyForm?.(view.parent.row,answer)} {replyVote?.(view.parent.row,child)} {removeItem?.(view.parent.row,child,close)}
        {reportItem?.(view.parent.row,child)}
          </article>)}
        </section>}
      </article>}
      {view?.missing&&<p>Bu katkı artık bu baskıda görüntülenemiyor.</p>}
      {view?.guide&&<><h2>{current}. baskı için seçim{sample?" · Örnek":""}</h2>
        {sample&&<section style={{background:"#f2e7ce",padding:18,borderRadius:12,color:"#173d37"}}>
          <strong>90 katkıdan kaçı puan eşiğini geçti?</strong>
          <p>Bu denemede sayıyı değiştirerek seçimin ne zaman başlayacağını görebilirsiniz. Kendi notlarınız bu hesaba katılmaz.</p>
          <label>Nitelikli katkı sayısı · {qualified}
            <input style={{display:"block",width:"100%",accentColor:"#155d53"}} type="range" min="0" max="90" value={qualified} onChange={e=>changeQualified(Number(e.target.value))}/>
          </label>
          <p aria-live="polite">{progress.remaining?progress.remaining+" nitelikli katkı daha gerekiyor.":"Eşiğe ulaşıldı. Nitelikli katkılar arasından asıl puanı en yüksek 20 katkı değerlendirmeye girer."}</p>
          <button type="button" onClick={()=>changeQualified(39)}>39 katkıya dön</button>
        </section>}
        <p>Kitabını mühürle ekleyen üyeler günde üç özgün katkı sunabilir. Her 24 saatte 100 olumlu ve 100 olumsuz puan yenilenir. Kitabın mührüne sahip okurun asıl katkıya verdiği oy dört kat ağırlık taşır. Yanıt oyları bir kat sayılır.</p>
        {refreshSelection&&<div aria-live="polite">{selection?.refreshState==="loading"?"Seçim bilgileri yenileniyor…":<>
          {!progress&&<p>Güncel seçim bilgileri doğrulanamadı.</p>}
          <button type="button" onClick={refreshSelection}>Seçim bilgilerini yenile</button>
        </>}</div>}
        {progress?.minimumMain!=null&&<p>En az {progress.minimumMain} asıl puan veya {progress.minimumOverall} genel puan alan katkılar sayılır. Bir katkı iki koşulu da sağlasa bile bir kez sayılır. Nitelikli katkılar yalnızca asıl puana göre sıralanır. Puanlar eşitse daha yeni katkı öne geçer.</p>}
        {!sample&&progress&&<p>Kitap genelinde {progress.waiting} / {progress.threshold} {selection?.minimumMain!=null?"nitelikli katkı":"katkı"} toplandı. {progress.remaining?"Seçim için "+progress.remaining+(selection?.minimumMain!=null?" nitelikli katkı daha gerekiyor.":" katkı daha gerekiyor."):"Seçim eşiğine ulaşıldı."} Nitelikli katkılar arasından asıl puanı en yüksek {progress.places} katkı değerlendirmeye alınacak.</p>}
        <p>Değerlendirilecek katkı sayısı, baskı eşiğinin yarısıdır. Eşik tek sayıysa sonuç yukarı yuvarlanır. Örneğin eşik 40 iken 41 nitelikli katkı da olsa ilk 20 değerlendirilir. Baskı yayımlandığında kapağına dokunarak seçilen katkıları görebilirsiniz.</p></>}
      {view?.list&&(view.list.length?<div className={s.gallery}>{view.list.map(card)}</div>:<p>Bu baskıda seçtiğiniz dilde görüntülenebilen katkı yok.</p>)}
      {row&&<><div className={s.line}>{scores(row)}<h2>{info(row).heading}</h2><button data-reader-trigger="details" onClick={()=>open({details:row,parent:view})}>Yazar ve Ayrıntılar</button></div>
        {explain(row)}
        <p>{info(row).name} · {info(row).kind}</p>
        {row.section&&<p>{sectionLabel(row.section)} · Kaynak baskı {row.origin}</p>}
        {row.summary&&<p><i>{row.summary}</i></p>}
        <div style={{display:"flex",flexWrap:"wrap",gap:10,alignItems:"center"}}>
          {discussionLink(row)?<a href={discussionLink(row)} style={{color:"#075338"}}>Kaynak baskıdaki yanıtlara git →</a>:<button onClick={()=>anchor.current.scrollIntoView()}>Yanıtlara git ↓</button>}
          {replyForm?.(row)} {mainVote?.(row)}
        </div>
        <div className={s.read}>{file(row)}{sample?<p>{row.content}</p>:<TranslatedContent contribution={row}/>}</div>
        <h2 ref={anchor}>{discussionLink(row)||retryReplies?"Yanıtlar":"Yanıtlar ("+replies(row).length+")"}</h2>
        {discussionLink(row)&&<p>Bu katkı başka bir baskıdan bağlandı. Yanıt dizisine katkının yazıldığı baskıdan ulaşabilirsiniz. <a style={{color:"#075338"}} href={discussionLink(row)}>Tartışmayı aç →</a></p>}
        {retryReplies&&<p role="alert">Yanıtlar yüklenemedi. <button onClick={retryReplies}>Tekrar dene</button></p>}
        {removeItem?.(row,null,close)}
        {reportItem?.(row,null)}
        {replies(row).map(r=><article key={r.id} style={{maxWidth:870,margin:"20px auto",borderTop:"1px solid #dac9ab",paddingTop:15,overflowWrap:"anywhere"}}>
          <small>{new Date(r.created_at).toLocaleString("tr-TR")}</small>
          {replyBadges(r)}
          {r.title&&<h4 dir="auto">{r.title}</h4>}<ReplyBody reply={r} contributionId={row.id} excerpt/>
          {!r.withdrawn&&replyVote?.(row,r)}
          {r.author_answer&&<small>Katkı sahibi yanıtladı　</small>}
          <button data-reader-trigger={"reply-"+r.id} onClick={()=>open({answer:r,parent:view,title:"Yanıt"})}>{r.withdrawn?"Kalan yanıtları göster":"Yanıtı büyüt"}{r.series.length?" · "+r.series.length+" yanıt":""}</button>
        </article>)}
        {!discussionLink(row)&&!sample&&!row.edition&&<button onClick={()=>{close();openVote(row.id)}}>Oylama ve yanıtlar →</button>}</>}
      {view?.details&&<><h2>Yazar ve Ayrıntılar</h2><p>Tür · {info(view.details).kind}</p>
        {people(view.details,info(view.details).name)}
        <p>{new Date(view.details.created_at).toLocaleString("tr-TR")} · {countLabel(view.details)}</p>
        <p>Olumlu +{view.details.positive||0}　Olumsuz −{view.details.negative||0}</p>
        {!sample&&view.details.id&&<VoteHistory key={view.details.id} id={view.details.id}/>}</>}
    </dialog>
  </div>
}
