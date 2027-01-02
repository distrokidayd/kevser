import {previewSealsOnly} from "./sealPreview.mjs";

export function roomsEnabled(env){
 return env.VERCEL_ENV==="production"?env.KEVSER_BOOK_ROOMS!=="disabled":
  env.VERCEL_ENV==="preview"&&env.KEVSER_BOOK_ROOMS==="enabled"&&!previewSealsOnly(env);
}

export function messagesEnabled(env){
 return env.VERCEL_ENV==="preview"&&env.KEVSER_READER_MESSAGES==="enabled"&&
  env.KEVSER_READER_RELATIONS==="enabled"&&!previewSealsOnly(env);
}
