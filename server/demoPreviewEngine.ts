import dns from 'node:dns/promises';
import net from 'node:net';

export type SmartScreenshotStatus =
  | 'captured'
  | 'fallback_og'
  | 'fallback_twitter'
  | 'fallback_favicon';

export interface SmartPreviewResponse {
  ok: true;
  finalUrl: string;
  domain: string;
  name: string;
  subtitle: string;
  pageTitle: string;
  metaDescription: string;
  ogTitle: string;
  ogDescription: string;
  description: string;
  ogImageUrl: string;
  twitterImageUrl: string;
  faviconUrl: string;
  screenshotDataUrl: string;
  screenshotSource: 'auto_microlink' | 'auto_thumio' | 'og_image' | 'twitter_image' | 'favicon';
  screenshotStatus: SmartScreenshotStatus;
  screenshotMessage: string;
  fetchedAt: string;
}

export class PreviewValidationError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'PreviewValidationError';
    this.statusCode = statusCode;
  }
}

const MAX_REDIRECTS = 5;
const HTML_TIMEOUT_MS = 8_000;
const HTML_MAX_BYTES = 1_048_576; // 1 MB
const IMAGE_TIMEOUT_MS = 22_000;
const IMAGE_MAX_BYTES = 4 * 1024 * 1024; // 4 MB

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata.goog',
  'metadata',
  'instance-data',
]);

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const num = Number(part);
    if (num < 0 || num > 255) return null;
    value = ((value << 8) | num) >>> 0;
  }
  return value;
}

function isPublicIPv4(ip: string): boolean {
  const n = ipv4ToInt(ip);
  if (n === null) return false;
  const a = (n >>> 24) & 0xff;
  const b = (n >>> 16) & 0xff;
  const c = (n >>> 8) & 0xff;

  // 0.0.0.0/8 (This network)
  if (a === 0) return false;
  // 10.0.0.0/8 (Private RFC1918)
  if (a === 10) return false;
  // 100.64.0.0/10 (Carrier-grade NAT RFC6598)
  if (a === 100 && b >= 64 && b <= 127) return false;
  // 127.0.0.0/8 (Loopback)
  if (a === 127) return false;
  // 169.254.0.0/16 (Link-local & Cloud Metadata 169.254.169.254)
  if (a === 169 && b === 254) return false;
  // 172.16.0.0/12 (Private RFC1918)
  if (a === 172 && b >= 16 && b <= 31) return false;
  // 192.0.0.0/24 (IETF Protocol Assignments)
  if (a === 192 && b === 0 && c === 0) return false;
  // 192.0.2.0/24 (TEST-NET-1)
  if (a === 192 && b === 0 && c === 2) return false;
  // 192.168.0.0/16 (Private RFC1918)
  if (a === 192 && b === 168) return false;
  // 198.18.0.0/15 (Benchmarking)
  if (a === 198 && (b === 18 || b === 19)) return false;
  // 198.51.100.0/24 (TEST-NET-2)
  if (a === 198 && b === 51 && c === 100) return false;
  // 203.0.113.0/24 (TEST-NET-3)
  if (a === 203 && b === 0 && c === 113) return false;
  // 224.0.0.0/4 (Multicast) & 240.0.0.0/4 (Reserved/Broadcast)
  if (a >= 224) return false;

  return true;
}

function expandIPv6ToGroups(rawIp: string): number[] | null {
  const withoutZone = rawIp.split('%')[0].toLowerCase();
  // Handle IPv4-embedded IPv6 tail (e.g. ::ffff:127.0.0.1)
  let normalized = withoutZone;
  const lastColon = normalized.lastIndexOf(':');
  if (lastColon !== -1 && normalized.slice(lastColon + 1).includes('.')) {
    const ipv4Tail = normalized.slice(lastColon + 1);
    const v4Int = ipv4ToInt(ipv4Tail);
    if (v4Int === null) return null;
    const hi = ((v4Int >>> 16) & 0xffff).toString(16);
    const lo = (v4Int & 0xffff).toString(16);
    normalized = `${normalized.slice(0, lastColon + 1)}${hi}:${lo}`;
  }

  const halves = normalized.split('::');
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : [];

  let groups: string[];
  if (halves.length === 2) {
    const missing = 8 - (left.length + right.length);
    if (missing < 0) return null;
    groups = [...left, ...Array(missing).fill('0'), ...right];
  } else {
    if (left.length !== 8) return null;
    groups = left;
  }

  const nums: number[] = [];
  for (const g of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    nums.push(parseInt(g, 16));
  }
  return nums;
}

export function isPublicIpAddress(ip: string): boolean {
  const cleaned = ip.trim().replace(/^\[|\]$/g, '');
  const version = net.isIP(cleaned);
  if (version === 4) {
    return isPublicIPv4(cleaned);
  }
  if (version === 6) {
    const g = expandIPv6ToGroups(cleaned);
    if (!g) return false;
    // :: (unspecified)
    if (g.every((x) => x === 0)) return false;
    // ::1 (loopback)
    if (g.slice(0, 7).every((x) => x === 0) && g[7] === 1) return false;
    // ::ffff:0:0/96 (IPv4-mapped IPv6)
    if (g.slice(0, 5).every((x) => x === 0) && g[5] === 0xffff) {
      const mappedIp = `${(g[6] >>> 8) & 0xff}.${g[6] & 0xff}.${(g[7] >>> 8) & 0xff}.${g[7] & 0xff}`;
      return isPublicIPv4(mappedIp);
    }
    // 64:ff9b::/96 (NAT64 well-known prefix)
    if (g[0] === 0x0064 && g[1] === 0xff9b && g.slice(2, 6).every((x) => x === 0)) {
      const mappedIp = `${(g[6] >>> 8) & 0xff}.${g[6] & 0xff}.${(g[7] >>> 8) & 0xff}.${g[7] & 0xff}`;
      return isPublicIPv4(mappedIp);
    }
    // fc00::/7 (Unique Local Address)
    if ((g[0] & 0xfe00) === 0xfc00) return false;
    // fe80::/10 (Link-local)
    if ((g[0] & 0xffc0) === 0xfe80) return false;
    // fec0::/10 (Deprecated site-local)
    if ((g[0] & 0xffc0) === 0xfec0) return false;
    // ff00::/8 (Multicast)
    if ((g[0] & 0xff00) === 0xff00) return false;
    // 2001:db8::/32 (Documentation)
    if (g[0] === 0x2001 && g[1] === 0x0db8) return false;
    return true;
  }
  return false;
}

export async function validatePublicHttpsUrl(rawInput: string): Promise<URL> {
  const trimmed = (rawInput || '').trim();
  if (!trimmed || trimmed.length > 500) {
    throw new PreviewValidationError('URL aplikasi wajib diisi (maksimal 500 karakter).');
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new PreviewValidationError(
      'Format URL tidak valid. Gunakan format lengkap seperti https://nama-aplikasi.vercel.app/',
    );
  }

  if (parsed.protocol !== 'https:') {
    throw new PreviewValidationError(
      'Hanya URL aman berawalan https:// yang diizinkan untuk preview otomatis.',
    );
  }

  if (parsed.username || parsed.password) {
    throw new PreviewValidationError('URL tidak boleh mengandung kredensial (username/password).');
  }

  if (parsed.port && parsed.port !== '443') {
    throw new PreviewValidationError('Hanya port HTTPS standar (443) yang diizinkan.');
  }

  const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (!host || host.length > 253) {
    throw new PreviewValidationError('Nama domain pada URL tidak valid.');
  }

  if (
    BLOCKED_HOSTNAMES.has(host) ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localdomain') ||
    host.endsWith('.home.arpa')
  ) {
    throw new PreviewValidationError('Akses ke alamat lokal atau jaringan internal tidak diizinkan.');
  }

  // Direct IP literal check
  const bareHost = host.replace(/^\[|\]$/g, '');
  if (net.isIP(bareHost)) {
    if (!isPublicIpAddress(bareHost)) {
      throw new PreviewValidationError(
        'Akses ke alamat IP privat, loopback, atau metadata cloud tidak diizinkan.',
      );
    }
    return parsed;
  }

  // Must have a public TLD dot
  if (!host.includes('.')) {
    throw new PreviewValidationError('Gunakan nama domain publik yang lengkap (contoh: nama.vercel.app).');
  }

  // Resolve DNS records and enforce EVERY resolved IP is strictly public
  let records: Array<{ address: string; family: number }>;
  try {
    records = await dns.lookup(host, { all: true, verbatim: true });
  } catch {
    throw new PreviewValidationError(
      `Domain "${host}" tidak dapat ditemukan. Periksa kembali penulisan URL aplikasi.`,
    );
  }

  if (!records || records.length === 0) {
    throw new PreviewValidationError(`Domain "${host}" tidak memiliki alamat DNS aktif.`);
  }

  for (const record of records) {
    if (!isPublicIpAddress(record.address)) {
      throw new PreviewValidationError(
        'Domain ini mengarah ke alamat jaringan internal dan diblokir demi keamanan server.',
      );
    }
  }

  return parsed;
}

function decodeHtmlEntities(input: string): string {
  const named: Record<string, string> = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: ' ',
    mdash: '—',
    ndash: '–',
    middot: '·',
    rsquo: '’',
    lsquo: '‘',
    rdquo: '”',
    ldquo: '“',
    copy: '©',
  };
  return input
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&([a-z]+);/gi, (match, name) => named[name.toLowerCase()] ?? match);
}

function sanitizeText(raw: string | null | undefined, maxLen: number): string {
  if (!raw) return '';
  return decodeHtmlEntities(raw)
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function parseAttributes(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(tag)) !== null) {
    const key = match[1].toLowerCase();
    const val = match[2] ?? match[3] ?? match[4] ?? '';
    attrs[key] = decodeHtmlEntities(val).trim();
  }
  return attrs;
}

function resolveSafeHttpsAssetUrl(raw: string | undefined, baseUrl: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('javascript:')) return '';
  try {
    const resolved = new URL(trimmed, baseUrl);
    if (resolved.protocol !== 'https:') return '';
    const host = resolved.hostname.toLowerCase().replace(/\.$/, '');
    if (
      !host ||
      BLOCKED_HOSTNAMES.has(host) ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      (net.isIP(host.replace(/^\[|\]$/g, '')) && !isPublicIpAddress(host))
    ) {
      return '';
    }
    return resolved.toString().slice(0, 500);
  } catch {
    return '';
  }
}

interface ParsedHtmlMetadata {
  pageTitle: string;
  metaDescription: string;
  ogTitle: string;
  ogDescription: string;
  ogImageUrl: string;
  twitterImageUrl: string;
  faviconUrl: string;
}

function extractMetadataFromHtml(html: string, baseUrl: string): ParsedHtmlMetadata {
  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const pageTitle = sanitizeText(titleMatch?.[1], 160);

  let metaDescription = '';
  let ogTitle = '';
  let ogDescription = '';
  let ogImageUrl = '';
  let twitterImageUrl = '';
  let faviconUrl = '';

  const metaTags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of metaTags) {
    const attrs = parseAttributes(tag);
    const content = attrs.content || '';
    if (!content) continue;
    const name = (attrs.name || '').toLowerCase();
    const prop = (attrs.property || '').toLowerCase();

    if (!metaDescription && name === 'description') {
      metaDescription = sanitizeText(content, 500);
    } else if (!ogTitle && prop === 'og:title') {
      ogTitle = sanitizeText(content, 160);
    } else if (!ogDescription && prop === 'og:description') {
      ogDescription = sanitizeText(content, 500);
    } else if (!ogImageUrl && (prop === 'og:image' || prop === 'og:image:secure_url')) {
      ogImageUrl = resolveSafeHttpsAssetUrl(content, baseUrl);
    } else if (!twitterImageUrl && (name === 'twitter:image' || prop === 'twitter:image')) {
      twitterImageUrl = resolveSafeHttpsAssetUrl(content, baseUrl);
    } else if (!metaDescription && name === 'twitter:description') {
      metaDescription = sanitizeText(content, 500);
    }
  }

  const linkTags = html.match(/<link\b[^>]*>/gi) || [];
  for (const tag of linkTags) {
    const attrs = parseAttributes(tag);
    const rel = (attrs.rel || '').toLowerCase();
    const href = attrs.href || '';
    if (!href) continue;
    if (
      rel === 'icon' ||
      rel === 'shortcut icon' ||
      rel === 'apple-touch-icon' ||
      rel.split(/\s+/).includes('icon')
    ) {
      const candidate = resolveSafeHttpsAssetUrl(href, baseUrl);
      if (candidate) {
        faviconUrl = candidate;
        if (rel === 'icon' || rel === 'apple-touch-icon') break;
      }
    }
  }

  return {
    pageTitle,
    metaDescription,
    ogTitle,
    ogDescription,
    ogImageUrl,
    twitterImageUrl,
    faviconUrl,
  };
}

async function readBoundedText(response: Response, maxBytes: number): Promise<string> {
  if (!response.body) {
    const text = await response.text();
    return text.slice(0, maxBytes);
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      if (total + value.byteLength > maxBytes) {
        chunks.push(value.subarray(0, Math.max(0, maxBytes - total)));
        break;
      }
      chunks.push(value);
      total += value.byteLength;
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
  return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf8');
}

async function readBoundedBuffer(response: Response, maxBytes: number): Promise<Buffer> {
  const contentLength = Number(response.headers.get('content-length') || 0);
  if (contentLength > maxBytes) {
    throw new Error('Ukuran gambar melebihi batas maksimum 4 MB.');
  }
  if (!response.body) {
    const buf = Buffer.from(await response.arrayBuffer());
    if (buf.byteLength > maxBytes) {
      throw new Error('Ukuran gambar melebihi batas maksimum 4 MB.');
    }
    return buf;
  }
  const reader = response.body.getReader();
  const chunks: Buffer[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        throw new Error('Ukuran gambar melebihi batas maksimum 4 MB.');
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
  return Buffer.concat(chunks);
}

function detectImageMime(buf: Buffer): 'image/png' | 'image/jpeg' | 'image/webp' | null {
  if (buf.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return 'image/png';
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

async function fetchHtmlWithSafeRedirects(initialUrl: URL): Promise<{
  finalUrl: URL;
  html: string;
}> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const response = await fetch(currentUrl.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(HTML_TIMEOUT_MS),
      headers: {
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1',
        'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8',
        'User-Agent': 'SAKITA-SmartPreview/1.0 (+https://sekolahaikita.my.id)',
      },
    });

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get('location');
      if (!location) {
        throw new PreviewValidationError('Server tujuan mengembalikan redirect tanpa alamat tujuan.');
      }
      if (hop === MAX_REDIRECTS) {
        throw new PreviewValidationError('URL terlalu banyak melakukan pengalihan (redirect).');
      }
      let nextRaw: string;
      try {
        nextRaw = new URL(location, currentUrl).toString();
      } catch {
        throw new PreviewValidationError('Alamat pengalihan (redirect) tidak valid.');
      }
      currentUrl = await validatePublicHttpsUrl(nextRaw);
      continue;
    }

    if (!response.ok) {
      throw new PreviewValidationError(
        `Aplikasi tidak dapat diakses (HTTP ${response.status}). Pastikan link demo aktif dan publik.`,
      );
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    const isHtmlLike =
      !contentType ||
      contentType.includes('text/html') ||
      contentType.includes('application/xhtml');
    const html = isHtmlLike ? await readBoundedText(response, HTML_MAX_BYTES) : '';
    return { finalUrl: currentUrl, html };
  }

  throw new PreviewValidationError('Gagal menjangkau halaman aplikasi tujuan.');
}

function deriveNameAndSubtitle(
  ogTitle: string,
  pageTitle: string,
  domain: string,
): { name: string; subtitle: string } {
  const bestTitle = (ogTitle || pageTitle || '').trim();
  if (bestTitle) {
    // Split common separators like "SAKITA PPDB — Smart Admission System"
    const sepMatch = bestTitle.match(/^(.+?)\s+[—–|]\s+(.+)$/);
    if (sepMatch && sepMatch[1].trim().length >= 2 && sepMatch[1].trim().length <= 60) {
      return {
        name: sepMatch[1].trim().slice(0, 140),
        subtitle: sepMatch[2].trim().slice(0, 180),
      };
    }
    return {
      name: bestTitle.slice(0, 140),
      subtitle: '',
    };
  }

  // Fallback: derive readable name from domain (never invent fake descriptions)
  const slugPart = domain
    .replace(/\.(vercel\.app|netlify\.app|web\.app|firebaseapp\.com|my\.id|com|id|org|net)$/i, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  const formatted = slugPart
    ? slugPart.replace(/\b\w/g, (ch) => ch.toUpperCase())
    : domain;
  return {
    name: formatted.slice(0, 140),
    subtitle: '',
  };
}

interface ScreenshotAttemptResult {
  dataUrl: string;
  source: 'auto_microlink' | 'auto_thumio';
  spaTitle?: string;
  spaDescription?: string;
  spaImage?: string;
  spaLogo?: string;
}

async function tryMicrolinkScreenshot(targetUrl: string): Promise<{
  result: ScreenshotAttemptResult | null;
  reason?: string;
}> {
  const apiUrl = new URL('https://api.microlink.io/');
  apiUrl.searchParams.set('url', targetUrl);
  apiUrl.searchParams.set('screenshot', 'true');
  apiUrl.searchParams.set('viewport.width', '1280');
  apiUrl.searchParams.set('viewport.height', '720');
  apiUrl.searchParams.set('viewport.deviceScaleFactor', '1');
  apiUrl.searchParams.set('waitForTimeout', '2500');
  apiUrl.searchParams.set('meta', 'true');

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'User-Agent': 'SAKITA-SmartPreview/1.0',
  };
  const apiKey = process.env.MICROLINK_API_KEY?.trim();
  if (apiKey) {
    headers['x-api-key'] = apiKey;
  }

  try {
    const res = await fetch(apiUrl.toString(), {
      method: 'GET',
      signal: AbortSignal.timeout(IMAGE_TIMEOUT_MS),
      headers,
    });
    const payload = (await res.json()) as {
      status?: string;
      message?: string;
      data?: {
        title?: string;
        description?: string;
        screenshot?: { url?: string };
        image?: { url?: string };
        logo?: { url?: string };
      };
    };

    if (!res.ok || payload.status !== 'success' || !payload.data?.screenshot?.url) {
      return {
        result: null,
        reason: payload.message || `Microlink HTTP ${res.status}`,
      };
    }

    const shotUrl = resolveSafeHttpsAssetUrl(payload.data.screenshot.url, 'https://api.microlink.io');
    if (!shotUrl) {
      return { result: null, reason: 'URL screenshot Microlink tidak valid.' };
    }

    const imgRes = await fetch(shotUrl, {
      method: 'GET',
      signal: AbortSignal.timeout(IMAGE_TIMEOUT_MS),
    });
    if (!imgRes.ok) {
      return { result: null, reason: `Gagal mengunduh gambar screenshot (HTTP ${imgRes.status}).` };
    }
    const buf = await readBoundedBuffer(imgRes, IMAGE_MAX_BYTES);
    const mime = detectImageMime(buf);
    if (!mime || buf.length < 5_000) {
      return { result: null, reason: 'Output screenshot bukan gambar valid.' };
    }

    return {
      result: {
        dataUrl: `data:${mime};base64,${buf.toString('base64')}`,
        source: 'auto_microlink',
        spaTitle: sanitizeText(payload.data.title, 160),
        spaDescription: sanitizeText(payload.data.description, 500),
        spaImage: resolveSafeHttpsAssetUrl(payload.data.image?.url, targetUrl),
        spaLogo: resolveSafeHttpsAssetUrl(payload.data.logo?.url, targetUrl),
      },
    };
  } catch (err) {
    return {
      result: null,
      reason: err instanceof Error ? err.message : 'Timeout saat menghubungi layanan screenshot.',
    };
  }
}

async function tryThumIoScreenshot(targetUrl: string): Promise<{
  result: ScreenshotAttemptResult | null;
  reason?: string;
}> {
  const thumUrl = `https://image.thum.io/get/width/1280/crop/720/wait/3/noanimate/${targetUrl}`;
  try {
    const imgRes = await fetch(thumUrl, {
      method: 'GET',
      signal: AbortSignal.timeout(IMAGE_TIMEOUT_MS),
      headers: {
        'User-Agent': 'SAKITA-SmartPreview/1.0 (+https://sekolahaikita.my.id)',
      },
    });
    if (!imgRes.ok) {
      return { result: null, reason: `Thum.io HTTP ${imgRes.status}` };
    }
    const buf = await readBoundedBuffer(imgRes, IMAGE_MAX_BYTES);
    const mime = detectImageMime(buf);
    if (!mime || buf.length < 15_000) {
      return { result: null, reason: 'Screenshot sekunder belum siap atau terlalu kecil.' };
    }
    return {
      result: {
        dataUrl: `data:${mime};base64,${buf.toString('base64')}`,
        source: 'auto_thumio',
      },
    };
  } catch (err) {
    return {
      result: null,
      reason: err instanceof Error ? err.message : 'Timeout saat mengambil screenshot sekunder.',
    };
  }
}

export async function extractSmartDemoPreview(rawUrl: string): Promise<SmartPreviewResponse> {
  // 1. Strict SSRF-safe HTTPS URL & DNS/IP check
  const validatedInitialUrl = await validatePublicHttpsUrl(rawUrl);

  // 2. Fetch HTML safely (validating every redirect hop)
  const { finalUrl, html } = await fetchHtmlWithSafeRedirects(validatedInitialUrl);
  const finalUrlStr = finalUrl.toString();
  const domain = finalUrl.hostname.toLowerCase().replace(/^www\./, '');

  // 3. Extract sanitized HTML metadata
  const htmlMeta = extractMetadataFromHtml(html, finalUrlStr);

  // 4. Capture real 1280x720 desktop screenshot (zero-cost multi-provider fallback)
  let shotDataUrl = '';
  let shotSource: SmartPreviewResponse['screenshotSource'] = 'favicon';
  let shotStatus: SmartScreenshotStatus = 'fallback_favicon';
  let shotMessage = '';

  let spaTitle = '';
  let spaDescription = '';
  let spaImage = '';
  let spaLogo = '';

  const microAttempt = await tryMicrolinkScreenshot(finalUrlStr);
  if (microAttempt.result) {
    shotDataUrl = microAttempt.result.dataUrl;
    shotSource = 'auto_microlink';
    shotStatus = 'captured';
    shotMessage = 'Screenshot halaman depan (1280×720) berhasil diambil secara otomatis.';
    spaTitle = microAttempt.result.spaTitle || '';
    spaDescription = microAttempt.result.spaDescription || '';
    spaImage = microAttempt.result.spaImage || '';
    spaLogo = microAttempt.result.spaLogo || '';
  } else {
    // Automatic fallback to free real browser screenshot service (Thum.io)
    const thumAttempt = await tryThumIoScreenshot(finalUrlStr);
    if (thumAttempt.result) {
      shotDataUrl = thumAttempt.result.dataUrl;
      shotSource = 'auto_thumio';
      shotStatus = 'captured';
      shotMessage = 'Screenshot halaman depan (1280×720) berhasil diambil secara otomatis.';
    } else {
      // Honest visual fallback hierarchy: OG image -> Twitter image -> Favicon card
      const ogImg = htmlMeta.ogImageUrl || spaImage;
      if (ogImg) {
        shotSource = 'og_image';
        shotStatus = 'fallback_og';
        shotMessage =
          'Layanan screenshot otomatis sedang sibuk; menggunakan gambar Open Graph resmi aplikasi sebagai preview.';
      } else if (htmlMeta.twitterImageUrl) {
        shotSource = 'twitter_image';
        shotStatus = 'fallback_twitter';
        shotMessage =
          'Layanan screenshot otomatis sedang sibuk; menggunakan gambar metadata Twitter aplikasi sebagai preview.';
      } else {
        shotSource = 'favicon';
        shotStatus = 'fallback_favicon';
        shotMessage =
          'Screenshot otomatis belum tersedia saat ini. Metadata berhasil diambil — Anda tetap bisa langsung mempublikasikan atau mengunggah screenshot manual.';
      }
    }
  }

  const pageTitle = htmlMeta.pageTitle || spaTitle;
  const ogTitle = htmlMeta.ogTitle || '';
  const metaDescription = htmlMeta.metaDescription || spaDescription;
  const ogDescription = htmlMeta.ogDescription || '';
  const ogImageUrl = htmlMeta.ogImageUrl || spaImage;
  const twitterImageUrl = htmlMeta.twitterImageUrl || '';
  const faviconUrl =
    htmlMeta.faviconUrl ||
    spaLogo ||
    resolveSafeHttpsAssetUrl('/favicon.ico', finalUrl.origin);

  const { name, subtitle } = deriveNameAndSubtitle(ogTitle, pageTitle, domain);
  const description = (ogDescription || metaDescription || '').slice(0, 1200);

  return {
    ok: true,
    finalUrl: finalUrlStr,
    domain,
    name,
    subtitle,
    pageTitle,
    metaDescription,
    ogTitle,
    ogDescription,
    description,
    ogImageUrl,
    twitterImageUrl,
    faviconUrl,
    screenshotDataUrl: shotDataUrl,
    screenshotSource: shotSource,
    screenshotStatus: shotStatus,
    screenshotMessage: shotMessage,
    fetchedAt: new Date().toISOString(),
  };
}
