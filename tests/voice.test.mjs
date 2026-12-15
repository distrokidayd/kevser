import {voiceType,maxVoice} from "../app/lib/voice.mjs";
import assert from "node:assert/strict";
import test from "node:test";
test("Ses kaydı için dosya adı yeterli değildir",()=>{
 const wav=Buffer.from("RIFF1234WAVEfmt 123456789");
 assert.equal(voiceType(wav,"audio/wav"),"audio/wav");
 assert.equal(voiceType(wav,"audio/mpeg"),null);
 assert.equal(voiceType(Buffer.from("RIFF"),"audio/wav"),null);
 const big=Buffer.alloc(maxVoice+1);wav.copy(big);
 assert.equal(voiceType(big,"audio/wav"),null);
});
