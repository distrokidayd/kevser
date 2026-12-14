import BookDiscussionPage from "../../../components/BookDiscussionPage";
export default async function Rubailer({searchParams}){return <BookDiscussionPage showTranslations={(await searchParams).sekme==="ceviriler"}/>}
