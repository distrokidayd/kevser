import {createHash} from "node:crypto";

// Only a storage namespace enters the calendar, never the account id or the book.
export function renderSuhuf(html,member){
  const scope=member?"member-"+createHash("sha256").update("kevser:suhuf:"+member).digest("hex"):"guest";
  return html.replace("/*READER*/null",JSON.stringify(scope));
}
