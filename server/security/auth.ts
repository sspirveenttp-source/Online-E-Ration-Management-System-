import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { UserRole } from '../../shared/types.ts';

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  return envSecret && envSecret.length >= 16 ? envSecret : EPHEMERAL_FALLBACK_SECRET;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export interface SessionTokenPayload {
  userId: string;
  role: UserRole;
  fullName: string;
  jti: string;
  exp: number;
}

const revokedTokenIds = new Map<string, number>();
let userActiveChecker: ((userId: string, role: UserRole) => boolean) | null = null;

export function setUserActiveChecker(checker: (userId: string, role: UserRole) => boolean): void {
  userActiveChecker = checker;
}

function pruneRevokedTokens(): void {
  const nowSec = Math.floor(Date.now() / 1000);
  for (const [jti, exp] of revokedTokenIds.entries()) {
    if (exp < nowSec) {
      revokedTokenIds.delete(jti);
    }
  }
}

export function signSessionToken(payload: Omit<SessionTokenPayload, 'exp' | 'jti'>, ttlSeconds = 60 * 60 * 12): string {
  const fullPayload: SessionTokenPayload = {
    ...payload,
    jti: crypto.randomBytes(12).toString('hex'),
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf-8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function revokeSessionToken(token?: string): void {
  if (!token) return;
  const payload = verifySessionToken(token);
  if (!payload) return;
  pruneRevokedTokens();
  revokedTokenIds.set(payload.jti, payload.exp);
}

export function verifySessionToken(token: string): SessionTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(signature, 'utf-8');
  const expectedBuf = Buffer.from(expectedSig, 'utf-8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as SessionTokenPayload;
    if (!parsed.userId || !parsed.role || !parsed.jti || typeof parsed.exp !== 'number') return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    if (revokedTokenIds.has(parsed.jti)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export interface SandboxGatewayTokenPayload {
  paymentId: string;
  gatewayRef: string;
  userId: string;
  amount: number;
  exp: number;
}

export function signSandboxGatewayToken(
  payload: Omit<SandboxGatewayTokenPayload, 'exp'>,
  ttlSeconds = 60 * 15,
): string {
  const fullPayload: SandboxGatewayTokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf-8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`gateway:${encoded}`)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifySandboxGatewayToken(token: string): SandboxGatewayTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`gateway:${encoded}`)
    .digest('base64url');
  const sigBuf = Buffer.from(signature, 'utf-8');
  const expectedBuf = Buffer.from(expectedSig, 'utf-8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as SandboxGatewayTokenPayload;
    if (!parsed.paymentId || !parsed.gatewayRef || !parsed.userId || typeof parsed.amount !== 'number' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export interface AuthenticatedRequest extends Request {
  auth?: SessionTokenPayload;
  rawToken?: string;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  if (userActiveChecker && !userActiveChecker(payload.userId, payload.role)) {
    res.status(401).json({ error: 'Account is inactive or unavailable. Please sign in again.' });
    return;
  }
  req.auth = payload;
  req.rawToken = token;
  next();
}

export function requireRole(role: UserRole) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (req.auth.role !== role) {
      res.status(403).json({ error: `Access denied. Required role: ${role}.` });
      return;
    }
    next();
  };
}

export function maskRationCardRef(cardRef: string): string {
  const cleaned = cardRef.trim().toUpperCase();
  const last4 = cleaned.slice(-4).padStart(4, 'X');
  return `XXXX-XXXX-${last4}`;
}

export function maskMobileNumber(mobile: string): string {
  const digits = mobile.replace(/\D/g, '');
  const last4 = digits.slice(-4).padStart(4, 'X');
  return `XXXXXX${last4}`;
}

// Ephemeral in-memory Demo OTP challenge store (5-minute TTL)
interface OtpChallenge {
  code: string;
  userId: string;
  purpose: 'login' | 'reset' | 'verify' | 'register';
  expiresAt: number;
}

const otpChallenges = new Map<string, OtpChallenge>();

export function issueDemoOtp(key: string, userId: string, purpose: OtpChallenge['purpose']): string {
  const code = String(crypto.randomInt(100000, 999999));
  otpChallenges.set(`${purpose}:${key}`, {
    code,
    userId,
    purpose,
    expiresAt: Date.now() + 5 * 60 * 1000,
  });
  return code;
}

export function consumeDemoOtp(key: string, purpose: OtpChallenge['purpose'], code: string): { valid: boolean; userId?: string } {
  const mapKey = `${purpose}:${key}`;
  const entry = otpChallenges.get(mapKey);
  if (!entry) return { valid: false };
  if (Date.now() > entry.expiresAt) {
    otpChallenges.delete(mapKey);
    return { valid: false };
  }
  const codeBuf = Buffer.from(code.trim(), 'utf-8');
  const expectedBuf = Buffer.from(entry.code, 'utf-8');
  if (codeBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(codeBuf, expectedBuf)) {
    return { valid: false };
  }
  otpChallenges.delete(mapKey);
  return { valid: true, userId: entry.userId };
}
