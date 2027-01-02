import {PreviewProfile} from "../../components/CreateProfile";
import ProfileClient from "./ProfileClient";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";
import {notFound} from "next/navigation";
import {workPaths} from "../../lib/classicLabels";
import {publisherBookRef} from "../../lib/publication.mjs";
import {houses} from "../../lib/houseServer";

const tabs = new Map([
  ["mesajlar","messages"], ["kitaplik","books"], ["cuzdan","wallet"],
  ["kimlik","profile"], ["yayinci","publisher"]
]);

export default async function ProfilePage({searchParams}) {
  const {sekme:requested,eser} = await searchParams;
  const section = tabs.has(requested) ? requested : null;
  const targetId = section==="kitaplik" && Object.keys(workPaths).find(id=>workPaths[id].join("-")===eser);
  let publisherTarget=null;
  if(section==="kitaplik" && eser!==undefined && !targetId){
    const ref=publisherBookRef(eser);
    if(!ref)notFound();
    const [house]=await houses(ref.house);
    const book=house?.books.find(b=>b.id===ref.book);
    if(!book)notFound();
    publisherTarget={id:eser,title:book.title,author:book.author};
  }
  return <><div style={{background:"#092a38",padding:"10px 5%",textAlign:"right"}}><a style={{color:"#ffda93"}} href="/tr/suhuf">Suhuf sayfamı düzenle →</a></div>
  {process.env.VERCEL_ENV==="preview"&&!previewSealsOnly(process.env)&&<PreviewProfile/>}
  <ProfileClient social={process.env.KEVSER_READER_RELATIONS==="enabled"} activeTab={tabs.get(section) || "messages"} section={section} targetId={targetId||null}
    publisherTarget={publisherTarget} trialSeals={previewSealsOnly(process.env)} showDemo={process.env.VERCEL_ENV==="preview"}/></>;
}
