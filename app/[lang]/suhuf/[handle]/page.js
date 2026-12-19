import Suhuf from "../../../components/Suhuf";
export default async function Page({params}){return <Suhuf handle={(await params).handle}/>}
