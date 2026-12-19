import {joinDiscussion} from "../../lib/joinDiscussion";
export async function POST(request) {
  return joinDiscussion(request,false);
}
