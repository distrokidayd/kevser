import BookDiscussionPage from "../../../components/BookDiscussionPage";
export default async function Rubailer({searchParams}){return <BookDiscussionPage showMedia={process.env.VERCEL_ENV==="preview"} showTranslations={(await searchParams).sekme==="ceviriler"}/>}
