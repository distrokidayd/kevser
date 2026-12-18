export function voteLimit({previous,positive,negative},direction){
  const available=direction===1?positive:negative;
  return Math.min(100,available+Math.max(0,previous*direction));
}

export function readPoints(raw){
  return /^(?:[1-9]\d?|100)$/.test(String(raw))?Number(raw):null;
}

// Only the amount charged in the current period can be returned.
export function votePreview(balance, direction, points) {
  const {previous, paid, positive, negative, factor} = balance;
  const same = Math.sign(previous) === direction;
  const cost = same ? Math.max(-paid, points - Math.abs(previous)) : points;
  const refund = same ? 0 : paid;
  const afterPositive = positive + (direction > 0 ? -cost : refund);
  const afterNegative = negative + (direction < 0 ? -cost : refund);
  return {
    cost, refund, afterPositive, afterNegative, score: direction * points * factor,
    allowed: Number.isInteger(points) && points >= 1 && points <= 100 &&
      Math.abs(direction) === 1 && Math.min(afterPositive, afterNegative) >= 0
  };
}
