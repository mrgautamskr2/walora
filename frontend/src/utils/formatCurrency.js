const CURRENCY_LOCALES = {
  INR: 'en-IN',
  USD: 'en-US',
  EUR: 'de-DE',
  GBP: 'en-GB',
  AED: 'en-AE',
  CAD: 'en-CA',
  AUD: 'en-AU',
  SGD: 'en-SG',
  JPY: 'ja-JP',
};

export function normalizeCurrency(currency) {
  return CURRENCY_LOCALES[currency] ? currency : 'INR';
}

/** Currency symbol for inputs / compact labels. */
export function getCurrencySymbol(currency = 'INR') {
  const code = normalizeCurrency(currency);
  try {
    const parts = new Intl.NumberFormat(CURRENCY_LOCALES[code], { style: 'currency', currency: code }).formatToParts(0);
    return parts.find((part) => part.type === 'currency')?.value || code;
  } catch {
    return code;
  }
}

/** Short axis / chip friendly format: ₹1.2k, ₹2.4L, ₹1.1Cr ... */
export function formatCompactCurrency(amount, currency = 'INR') {
  const code = normalizeCurrency(currency);
  const symbol = getCurrencySymbol(code);
  const value = Number(amount) || 0;
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  const short = (n) => {
    const rounded = n >= 100 ? Math.round(n) : Math.round(n * 10) / 10;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  };

  let body;
  if (code === 'INR') {
    if (abs >= 1e7) body = `${short(abs / 1e7)}Cr`;
    else if (abs >= 1e5) body = `${short(abs / 1e5)}L`;
    else if (abs >= 1e3) body = `${short(abs / 1e3)}k`;
    else body = String(Math.round(abs));
  } else if (abs >= 1e9) body = `${short(abs / 1e9)}B`;
  else if (abs >= 1e6) body = `${short(abs / 1e6)}M`;
  else if (abs >= 1e3) body = `${short(abs / 1e3)}k`;
  else body = String(Math.round(abs));

  return `${sign}${symbol}${body}`;
}

/**
 * Formats a number as currency.
 * Whole amounts hide decimals (₹1,200) and fractional amounts show two (₹1,200.50).
 */
export function formatCurrency(amount, currency = 'INR', options = {}) {
  const { compact = false, decimals } = options;
  const code = normalizeCurrency(currency);
  const value = Number(amount) || 0;

  if (compact) return formatCompactCurrency(value, code);

  const maxFractionDigits = decimals !== undefined ? decimals : 2;
  const minFractionDigits = decimals !== undefined ? decimals : Number.isInteger(value) ? 0 : 2;

  try {
    return new Intl.NumberFormat(CURRENCY_LOCALES[code], {
      style: 'currency',
      currency: code,
      minimumFractionDigits: minFractionDigits,
      maximumFractionDigits: maxFractionDigits,
    }).format(value);
  } catch {
    return `${getCurrencySymbol(code)}${value.toFixed(minFractionDigits)}`;
  }
}

export function formatNumber(value) {
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(Number(value) || 0);
}
