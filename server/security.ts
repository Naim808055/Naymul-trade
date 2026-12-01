import crypto from 'node:crypto';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

// In-memory fallback secret for HMAC signing when SESSION_SECRET env var is unset
const EPHEMERAL_SIGNING_KEY = crypto.randomBytes(32).toString('hex');

function getSigningKey(): string {
  return process.env.SESSION_SECRET?.trim() || EPHEMERAL_SIGNING_KEY;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function signAdminToken(payload: { sub: string; username: string; exp: number }): string {
  const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSigningKey()).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifyAdminToken(token: string): { sub: string; username: string; exp: number } | null {
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  if (!data || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', getSigningKey()).update(data).digest('base64url');
  if (!timingSafeEqualStr(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function generateSessionToken(): { raw: string; hash: string } {
  const raw = crypto.randomBytes(32).toString('hex');
  const hash = sha256Hex(raw);
  return { raw, hash };
}

export function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

const KEY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateLicenseKey(): string {
  const seg = () => {
    let out = '';
    const bytes = crypto.randomBytes(4);
    for (let i = 0; i < 4; i++) {
      out += KEY_ALPHABET[bytes[i] % KEY_ALPHABET.length];
    }
    return out;
  };
  return `NTP-${seg()}-${seg()}-${seg()}`;
}

export function generateOrderId(): string {
  const bytes = crypto.randomBytes(6);
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += KEY_ALPHABET[bytes[i] % KEY_ALPHABET.length];
  }
  return `NT${code}`;
}

export function resolveSafePath(baseDir: string, targetFile: string): string | null {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, targetFile);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    return null;
  }
  return resolvedTarget;
}

export function checkRateLimit(
  db: DatabaseSync,
  kind: string,
  ip: string,
  maxAttempts: number,
  windowSeconds: number
): boolean {
  const now = Math.floor(Date.now() / 1000);
  const cutoff = now - windowSeconds;
  db.prepare('DELETE FROM attempts WHERE attempted_at < ?').run(now - 86400);
  const row = db
    .prepare('SELECT COUNT(*) as cnt FROM attempts WHERE kind = ? AND ip = ? AND attempted_at >= ?')
    .get(kind, ip, cutoff) as { cnt: number };
  if (row && row.cnt >= maxAttempts) {
    return false;
  }
  db.prepare('INSERT INTO attempts (kind, ip, attempted_at) VALUES (?, ?, ?)').run(kind, ip, now);
  return true;
}

export function validateSafeHttpUrl(urlStr: string, allowedHosts?: string[]): URL | null {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host === '169.254.169.254' ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return null;
    }
    if (allowedHosts && !allowedHosts.includes(host)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function sendOwnerAlert(
  settings: Record<string, string>,
  message: string
): Promise<{ sent: boolean; channel?: string; detail?: string }> {
  const callmebotPhone = (settings.callmebot_phone || '').trim();
  const callmebotKey = (settings.callmebot_key || '').trim();
  if (callmebotPhone && callmebotKey) {
    try {
      const target = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(
        callmebotPhone
      )}&text=${encodeURIComponent(message)}&apikey=${encodeURIComponent(callmebotKey)}`;
      const res = await fetch(target, { signal: AbortSignal.timeout(7000) });
      if (res.ok) return { sent: true, channel: 'WhatsApp (CallMeBot)' };
    } catch (err) {
      return { sent: false, channel: 'WhatsApp (CallMeBot)', detail: String(err) };
    }
  }

  const tgToken = (settings.telegram_bot_token || '').trim();
  const tgChatId = (settings.telegram_chat_id || '').trim();
  if (tgToken && tgChatId) {
    try {
      const target = `https://api.telegram.org/bot${encodeURIComponent(tgToken)}/sendMessage`;
      const res = await fetch(target, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: tgChatId, text: message }),
        signal: AbortSignal.timeout(7000),
      });
      if (res.ok) return { sent: true, channel: 'Telegram' };
    } catch (err) {
      return { sent: false, channel: 'Telegram', detail: String(err) };
    }
  }

  const metaToken = (settings.meta_wa_token || '').trim();
  const metaPhoneId = (settings.meta_wa_phone_id || '').trim();
  const metaTo = (settings.meta_wa_to || '').trim();
  if (metaToken && metaPhoneId && metaTo) {
    try {
      const target = `https://graph.facebook.com/v19.0/${encodeURIComponent(metaPhoneId)}/messages`;
      const res = await fetch(target, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${metaToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: metaTo,
          type: 'text',
          text: { body: message },
        }),
        signal: AbortSignal.timeout(7000),
      });
      if (res.ok) return { sent: true, channel: 'WhatsApp (Meta Cloud)' };
    } catch (err) {
      return { sent: false, channel: 'WhatsApp (Meta Cloud)', detail: String(err) };
    }
  }

  return { sent: false, detail: 'No alert channel configured in Settings.' };
}
