import {previewSealsOnly} from "../../../lib/sealPreview.mjs";
import BookDiscussionPage from "../../../components/BookDiscussionPage";
export default async function Rubailer({searchParams}){return <BookDiscussionPage trialVotes={previewSealsOnly(process.env)} showMedia={process.env.VERCEL_ENV==="preview"} showTranslations={(await searchParams).sekme==="ceviriler"}/>}
