export function roundImpact(round,floor){
  if(!round || round.remaining!==0 ||
     !Number.isInteger(floor) || floor>=0 || floor< -2147483648 ||
     !Number.isFinite(round.mean))return null;
  const cutoff=-round.mean<=floor ? -round.mean : null;
  const excluded=cutoff===null?[]:round.potential??(round.cutoff===cutoff?round.excluded:null);
  if(!Array.isArray(excluded))return null;
  const carried=round.waiting-round.places-excluded.filter(item=>item.qualified!==false).length;
  return {cutoff,excluded,carried,needed:round.nextThreshold-carried};
}
