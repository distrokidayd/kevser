import test from "node:test";
import assert from "node:assert/strict";
import {captureReply,releaseInput,inputSession} from "../app/lib/replyRecorder.mjs";
function mock(){
 return {mimeType:"audio/webm;codecs=opus",start(){this.state="recording"},stop(){this.state="inactive";this.onstop?.()}};
}
test("Stopping a recording yields one playable file",()=>{
 const rec=mock(),results=[],session=captureReply(rec,"audio",v=>results.push(v));
 rec.ondataavailable({data:new Blob(["voice"])});
 session.stop();session.stop();
 assert.equal(results.length,1);
 assert.equal(results[0].type,"audio/webm");
});
test("Error followed by stop never saves partial data",()=>{
 const rec=mock(),results=[];
 captureReply(rec,"audio",v=>results.push(v));
 const late=rec.onstop;
 rec.ondataavailable({data:new Blob(["partial"])});
 rec.onerror();late();
 assert.deepEqual(results,[null]);
});
test("Cancellation detaches pending callbacks and both input tracks are released",()=>{
 const rec=mock(),session=captureReply(rec,"audio",()=>assert.fail());
 const late=rec.onstop;
 session.cancel();late();
 assert.equal(rec.state,"inactive");
 let stopped=0;
 releaseInput({getTracks:()=>[{stop(){stopped++}},{stop(){stopped++}}]});
 assert.equal(stopped,2);
});

test("Oturum kapandıktan sonra sonuçlanan kamera izni yeni kaydı etkilemez",async()=>{
 const device=inputSession(),stops=[];
 const input=id=>({getTracks:()=>["audio","video"].map(kind=>({stop:()=>stops.push([id,kind])}))});
 let epoch=1;
 const version=epoch;
 const pending=Promise.resolve(input("old")).then(stream=>device.accept(stream,epoch===version));
 epoch++;
 device.close();
 assert.equal(device.accept(input("current"),true),true);
 assert.equal(await pending,false);
 assert.deepEqual(stops,[["old","audio"],["old","video"]]);
 device.close();
 assert.equal(stops.length,4);
});
test("Görüntü ekrana gelmeden form kapanırsa mikrofon yalnız bir kez bırakılır",()=>{
 const device=inputSession();
 let stopped=0;
 assert.equal(device.accept({getTracks:()=>[{stop(){stopped++}}]},true),true);
 device.close();device.close();
 assert.equal(stopped,1);
});
