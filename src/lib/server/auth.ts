import { createHmac } from 'node:crypto';
import bcrypt from 'bcryptjs';

const COOKIE_NAME = 'session';
const TOKEN_EXPIRY_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const SALT_ROUNDS = 10;

export const hashPassword = async (password: string): Promise<string> =>
  bcrypt.hash(password, SALT_ROUNDS);

export const comparePassword = async (password: string, hash: string): Promise<boolean> =>
  bcrypt.compare(password, hash);

export function signToken(payload: string): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    console.error('[auth] signToken: SESSION_SECRET is not set');
  }
  const timestamp = Date.now();
  const sig = createHmac('sha256', secret!)
    .update(`${payload}.${timestamp}`)
    .digest('hex');
  return `${payload}.${timestamp}.${sig}`;
}

export function verifyToken(token: string): { payload: string; timestamp: number } | null {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    console.error('[auth] verifyToken: SESSION_SECRET is not set');
    return null;
  }

  // Use lastIndexOf to split from the end — JSON payloads contain dots
  const lastDot = token.lastIndexOf('.');
  const secondLastDot = token.lastIndexOf('.', lastDot - 1);
  if (lastDot <= secondLastDot || secondLastDot < 1) return null;

  const payload = token.slice(0, secondLastDot);
  const timestampStr = token.slice(secondLastDot + 1, lastDot);
  const sig = token.slice(lastDot + 1);

  if (!payload || !timestampStr || !sig) return null;

  const timestamp = Number(timestampStr);
  if (isNaN(timestamp) || timestamp <= 0) return null;

  // Expired after 30 days
  if (Date.now() - timestamp > TOKEN_EXPIRY_MS) {
    console.error('[auth] verifyToken: token expired, age:', Date.now() - timestamp, 'ms');
    return null;
  }

  const expectedSig = createHmac('sha256', secret)
    .update(`${payload}.${timestamp}`)
    .digest('hex');

  if (sig !== expectedSig) {
    console.error('[auth] verifyToken: signature mismatch');
    console.error('[auth]   expected:', expectedSig.slice(0, 16) + '...');
    console.error('[auth]   got:     ', sig.slice(0, 16) + '...');
    return null;
  }

  return { payload, timestamp };
}

export function createSession(userId: string, email: string): string {
  const payload = JSON.stringify({ userId, email, iat: Date.now() });
  return signToken(payload);
}

export function parseSession(token: string): { userId: string; email: string } | null {
  const result = verifyToken(token);
  if (!result) return null;
  try {
    return JSON.parse(result.payload) as { userId: string; email: string };
  } catch {
    return null;
  }
}

export const SESSION_COOKIE = {
  name: COOKIE_NAME,
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: Math.floor(TOKEN_EXPIRY_MS / 1000),
  path: '/',
} as const;

export function setCookie(token: string) {
  return `${SESSION_COOKIE.name}=${token}; ${
    SESSION_COOKIE.httpOnly ? 'HttpOnly; ' : ''
  }${SESSION_COOKIE.sameSite ? `SameSite=${SESSION_COOKIE.sameSite}; ` : ''
  }${SESSION_COOKIE.secure ? 'Secure; ' : ''
  }Path=${SESSION_COOKIE.path}; Max-Age=${SESSION_COOKIE.maxAge}`;
}

export function clearCookie() {
  return `${COOKIE_NAME}=; HttpOnly; SameSite=lax; Path=/; Max-Age=0`;
}
