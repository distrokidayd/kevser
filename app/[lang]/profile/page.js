import ProfileClient from "./ProfileClient";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";
import {notFound} from "next/navigation";
import {workPaths} from "../../lib/classicLabels";

const tabs = new Map([
  ["mesajlar","messages"], ["kitaplik","books"], ["cuzdan","wallet"],
  ["kimlik","profile"], ["yayinci","publisher"]
]);

export default async function ProfilePage({searchParams}) {
  const {sekme:requested,eser} = await searchParams;
  const section = tabs.has(requested) ? requested : null;
  const targetId = section==="kitaplik" && Object.keys(workPaths).find(id=>workPaths[id].join("-")===eser);
  if(section==="kitaplik" && eser!==undefined && !targetId)notFound();
  return <ProfileClient social={process.env.KEVSER_READER_RELATIONS==="enabled"} activeTab={tabs.get(section) || "messages"} section={section} targetId={targetId||null}
    trialSeals={previewSealsOnly(process.env)} showDemo={process.env.VERCEL_ENV==="preview"}/>;
}
