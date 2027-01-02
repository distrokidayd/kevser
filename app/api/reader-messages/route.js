import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";
import {validId} from "../../lib/replyMedia.mjs";
import {readerMessages} from "../../lib/readerMessages.mjs";
export async function POST(request){
 return readerMessages(request,{env:process.env,auth,classicDb,validId});
}
