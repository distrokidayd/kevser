import ProfileClient from "./ProfileClient";

const tabs = new Map([
  ["mesajlar","messages"], ["kitaplik","books"], ["cuzdan","wallet"],
  ["kimlik","profile"], ["yayinci","publisher"]
]);

export default async function ProfilePage({searchParams}) {
  const requested = (await searchParams).sekme;
  const section = tabs.has(requested) ? requested : null;
  return <ProfileClient activeTab={tabs.get(section) || "messages"} section={section}/>;
}
