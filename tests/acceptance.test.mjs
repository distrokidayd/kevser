import test from "node:test";
import assert from "node:assert/strict";
import {acceptance} from "../app/lib/acceptance.mjs";
const bytes=Buffer.from("RIFF1234WAVEfmt 123456789");
const row={agreement_text:"İlk sürüm",audio_type:"audio/wav",accepted_at:"2026-12-15T12:00:00Z",audio_bytes:"\\x"+bytes.toString("hex")};
test("Başvurudaki sözleşme ve ses kaydı birlikte okunur",()=>{
 assert.deepEqual(acceptance(row),{agreement:"İlk sürüm",acceptedAt:row.accepted_at,url:"data:audio/wav;base64,"+bytes.toString("base64")});
});
test("Eksik sözleşme, hatalı tür ve bozuk kayıt reddedilir",()=>{
 assert.equal(acceptance(null),null);
 for(const change of [{agreement_text:" "},{audio_bytes:null},{accepted_at:"?"},{audio_type:"text/html"},{audio_bytes:row.audio_bytes+"xx"},{audio_bytes:row.audio_bytes+"a"}])
   assert.equal(acceptance({...row,...change}),null);
});
