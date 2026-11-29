import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import {
  extractSmartDemoPreview,
  PreviewValidationError,
} from '../../../server/demoPreviewEngine';

const FIREBASE_JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
);

const INITIAL_ADMIN_EMAIL = (
  process.env.INITIAL_ADMIN_EMAIL || 'ahmadmahbubi@gmail.com'
).toLowerCase();

function loadFirebaseConfig(): { projectId: string; databaseId: string } {
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as {
        projectId?: string;
        firestoreDatabaseId?: string;
      };
      return {
        projectId: parsed.projectId || '',
        databaseId: parsed.firestoreDatabaseId || '(default)',
      };
    }
  } catch {
    // ignore
  }
  return { projectId: '', databaseId: '(default)' };
}

const rateBuckets = new Map<string, number[]>();

function isRateLimited(ip: string, maxRequests = 15, windowMs = 10 * 60 * 1000): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(ip) || []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxRequests) return true;
  timestamps.push(now);
  rateBuckets.set(ip, timestamps);
  return false;
}

async function isActiveAdminInFirestore(
  uid: string,
  idToken: string,
  projectId: string,
  databaseId: string,
): Promise<boolean> {
  if (!projectId || !/^[a-zA-Z0-9_-]{4,128}$/.test(uid)) return false;
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(databaseId)}/documents/admins/${encodeURIComponent(uid)}`;
    const resp = await fetch(url, {
      headers: { Authorization: `Bearer ${idToken}` },
      signal: AbortSignal.timeout(5000),
    });
    if (!resp.ok) return false;
    const data = (await resp.json()) as {
      fields?: { active?: { booleanValue?: boolean } };
    };
    return data.fields?.active?.booleanValue === true;
  } catch {
    return false;
  }
}

async function verifyAdminRequest(req: IncomingMessage): Promise<boolean> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  const { projectId, databaseId } = loadFirebaseConfig();
  if (!token || !projectId) return false;

  try {
    const { payload } = await jwtVerify(token, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    });
    const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : '';
    const emailVerified = payload.email_verified === true;
    const uid = typeof payload.sub === 'string' ? payload.sub : '';

    if (!uid || !email || !emailVerified) return false;
    if (email === INITIAL_ADMIN_EMAIL) return true;
    return await isActiveAdminInFirestore(uid, token, projectId, databaseId);
  } catch {
    return false;
  }
}

function sendJson(res: ServerResponse, statusCode: number, body: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(body));
}

async function readJsonBody(req: IncomingMessage & { body?: unknown }): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > 16 * 1024) {
      throw new PreviewValidationError('Payload permintaan terlalu besar.', 413);
    }
    chunks.push(buf);
  }
  if (chunks.length === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>;
  } catch {
    throw new PreviewValidationError('Format JSON permintaan tidak valid.', 400);
  }
}

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse,
): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Metode tidak diizinkan. Gunakan POST.' });
    return;
  }

  const forwarded = req.headers['x-forwarded-for'];
  const ip =
    (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim() ||
    req.socket?.remoteAddress ||
    'unknown';

  if (isRateLimited(ip)) {
    sendJson(res, 429, {
      error: 'Terlalu banyak permintaan preview otomatis. Tunggu beberapa menit lalu coba lagi.',
    });
    return;
  }

  const isAdmin = await verifyAdminRequest(req);
  if (!isAdmin) {
    sendJson(res, 401, {
      error: 'Akses ditolak. Diperlukan autentikasi admin SAKITA yang terverifikasi.',
    });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const url = typeof body.url === 'string' ? body.url : '';
    const preview = await extractSmartDemoPreview(url);
    sendJson(res, 200, preview);
  } catch (err) {
    if (err instanceof PreviewValidationError) {
      sendJson(res, err.statusCode, { error: err.message });
      return;
    }
    console.error('[demo-preview] unexpected error:', err);
    sendJson(res, 500, {
      error: 'Terjadi kendala saat mengambil preview otomatis. Coba lagi beberapa saat.',
    });
  }
}
