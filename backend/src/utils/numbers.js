function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function round1(value) {
  return Math.round((Number(value) + Number.EPSILON) * 10) / 10;
}

function percent(part, total) {
  if (!total) return 0;
  return round1((Number(part) / Number(total)) * 100);
}

module.exports = { round2, round1, percent };
