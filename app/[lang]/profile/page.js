import ProfileClient from "./ProfileClient";
import {workPaths} from "../../lib/classicLabels";

const tabs = new Map([
  ["mesajlar","messages"], ["kitaplik","books"], ["cuzdan","wallet"],
  ["kimlik","profile"], ["yayinci","publisher"]
]);

export default async function ProfilePage({searchParams}) {
  const {sekme:requested,eser} = await searchParams;
  const section = tabs.has(requested) ? requested : null;
  const targetId = section==="kitaplik" && Object.keys(workPaths).find(id=>workPaths[id].join("-")===eser);
  return <ProfileClient activeTab={tabs.get(section) || "messages"} section={section} targetId={targetId||null}
    showDemo={process.env.VERCEL_ENV==="preview"}/>;
}
