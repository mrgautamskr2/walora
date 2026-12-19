export function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'W';
  const first = parts[0][0] || '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return `${first}${last}`.toUpperCase();
}

export function getFirstName(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  return parts[0] || 'there';
}
