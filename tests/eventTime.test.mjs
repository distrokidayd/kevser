import test from "node:test";
import assert from "node:assert/strict";
import {eventLabel,localEventTimes,validEventInstant} from "../app/lib/eventTime.mjs";

test("Geçersiz takvim tarihi ve belirsiz saat biçimi kabul edilmez",()=>{
 for(const bad of ["2026-02-29T00:00:00.000Z","2026-07-31T12:00","2026-01-01T24:00:00.000Z",{}])
   assert.equal(validEventInstant(bad),false);
 assert.equal(validEventInstant("2028-02-29T16:00:00.000Z"),true);
 assert.deepEqual(localEventTimes("2026-02-29T12:00"),[]);
});
test("Yerel etkinlik saati, saat atlaması ve çift saat",()=>{
 const old=process.env.TZ;
 try{
   process.env.TZ="Europe/Berlin";
   assert.deepEqual(localEventTimes("2026-03-29T02:30"),[]);
   assert.deepEqual(localEventTimes("2026-10-25T02:30"),["2026-10-25T00:30:00.000Z","2026-10-25T01:30:00.000Z"]);
   process.env.TZ="Europe/Istanbul";
   const [time]=localEventTimes("2026-12-21T19:00");
   assert.equal(time,"2026-12-21T16:00:00.000Z");
   assert.match(eventLabel(time,"America/New_York"),/11:00/);
   assert.match(eventLabel(time,"Europe/Istanbul"),/19:00/);
 }finally{if(old===undefined)delete process.env.TZ;else process.env.TZ=old}
});
