// A wall-clock minute may occur twice, or not at all, when clocks change.
export function localEventTimes(value){
 if(typeof value!=="string"||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value))return [];
 const wall=Date.parse(value+":00Z");
 if(!Number.isFinite(wall))return [];
 const offsets=new Set([-1,0,1].map(day=>new Date(wall+day*86400000).getTimezoneOffset()));
 return [...offsets].map(minutes=>new Date(wall+minutes*60000)).filter(date=>
   new Date(+date-date.getTimezoneOffset()*60000).toISOString().slice(0,16)===value
 ).map(date=>date.toISOString()).sort();
}

export function validEventInstant(value){
 if(typeof value!=="string"||!/^[0-9]{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value))return false;
 const time=new Date(value);
 return Number.isFinite(+time)&&time.toISOString()===value;
}

export function eventLabel(value,timeZone){
 const date=new Date(value);
 if(!Number.isFinite(+date))return "Tarih doğrulanamadı";
 return new Intl.DateTimeFormat("tr-TR",{timeZone,day:"numeric",month:"long",year:"numeric",
    hour:"2-digit",minute:"2-digit",timeZoneName:"shortOffset"}).format(date);
}
