import { normalizeCode } from './guests';

export const ADMIN_CODES = ['pooja', 'sonu', 'dhrumil'];

// SHA-256 hex digest of the admin password (never stored in plain text)
const ADMIN_PASSWORD_SHA256 =
  'daaad6e5604e8e17bd9f108d91e26afe6281dac8fda0091040a7a6d7bd9b43b5';

export function isAdminCode(rawCode = '') {
  return ADMIN_CODES.includes(normalizeCode(rawCode));
}

export async function verifyAdminPassword(rawPassword = '') {
  const value = String(rawPassword);
  if (!value) return false;

  if (typeof crypto === 'undefined' || !crypto.subtle) {
    return false;
  }

  const encoded = new TextEncoder().encode(value);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  const hashHex = Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  return hashHex === ADMIN_PASSWORD_SHA256;
}
