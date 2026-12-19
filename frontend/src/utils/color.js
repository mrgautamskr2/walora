/** Converts '#rrggbb' (or '#rgb') to an rgba() string. Falls back to slate. */
export function hexToRgba(hex, alpha = 1) {
  if (typeof hex !== 'string') return `rgba(148, 163, 184, ${alpha})`;
  let value = hex.trim().replace('#', '');
  if (value.length === 3) value = value.split('').map((ch) => ch + ch).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(value)) return `rgba(148, 163, 184, ${alpha})`;
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Picks readable text color (dark/light) for a given hex background. */
export function readableTextColor(hex) {
  if (typeof hex !== 'string') return '#0b1b2b';
  let value = hex.trim().replace('#', '');
  if (value.length === 3) value = value.split('').map((ch) => ch + ch).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(value)) return '#0b1b2b';
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#0b1b2b' : '#ffffff';
}
