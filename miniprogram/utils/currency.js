function yuanToCents(yuan) {
  let raw = 0;
  if (typeof yuan === 'number') {
    raw = yuan;
  } else {
    const normalized = String(yuan || '').trim();
    if (!/^-?\d+(\.\d{1,2})?$/.test(normalized)) {
      return 0;
    }
    raw = Number(normalized);
  }
  if (!Number.isFinite(raw)) return 0;
  return Math.round(raw * 100);
}

function centsToYuan(cents) {
  const raw = Number(cents);
  const safe = Number.isFinite(raw) ? raw : 0;
  return (safe / 100).toFixed(2);
}

module.exports = {
  yuanToCents,
  centsToYuan
};
