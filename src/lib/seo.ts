import { INSTITUTIONAL_OFFICIAL_LOGO_URL } from './institutionalDefaults';

export const SEO_DEFAULTS = {
  home: {
    title: 'SEKOLAH AI KITA | Platform Pendidikan dan Pelatihan AI Indonesia',
    description:
      'SEKOLAH AI KITA merupakan platform pendidikan dan pelatihan AI online dan offline yang membantu masyarakat memahami, menguasai dan memanfaatkan AI untuk berkarya secara mandiri.',
  },
  about: {
    title: 'Mengenal SEKOLAH AI KITA | Belajar AI Sampai Paham dan Mandiri',
    description:
      'SEKOLAH AI KITA merupakan platform pendidikan dan pelatihan AI online dan offline yang membantu masyarakat memahami, menguasai dan memanfaatkan AI untuk berkarya secara mandiri.',
  },
  programs: {
    title: 'Program Pelatihan AI | SEKOLAH AI KITA',
    description:
      'Jelajahi daftar program pelatihan AI online dan offline SEKOLAH AI KITA (SAKITA) untuk membangun keterampilan praktis dan kemandirian digital.',
  },
  freeClasses: {
    title: 'Free Zoom Class AI | SEKOLAH AI KITA',
    description:
      'Ikuti kelas online gratis (Free Zoom Class) bersama SEKOLAH AI KITA dan mulai perjalananmu mengenal teknologi kecerdasan buatan.',
  },
  gallery: {
    title: 'Galeri Karya AI | SEKOLAH AI KITA',
    description:
      'Portofolio karya nyata hasil pemanfaatan AI dari ekosistem SEKOLAH AI KITA: aplikasi, website, landing page, desain, video, hingga otomasi digital.',
  },
  contact: {
    title: 'Kontak & Kerja Sama | SEKOLAH AI KITA',
    description:
      'Hubungi tim resmi SEKOLAH AI KITA untuk informasi pelatihan, konsultasi program, atau kerja sama pelatihan perusahaan, sekolah, pesantren, dan instansi.',
  },
} as const;

export interface PageSeoOptions {
  title: string;
  description: string;
  path?: string;
  imageUrl?: string;
  structuredData?: Record<string, unknown>;
}

function toAbsoluteUrl(rawUrl: string): string {
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
  const base =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://sekolahaikita.my.id';
  return `${base}${rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`}`;
}

export function applyPageSeo({
  title,
  description,
  path,
  imageUrl,
  structuredData,
}: PageSeoOptions): void {
  if (typeof document === 'undefined') return;
  const safeTitle = title.trim().slice(0, 180);
  const safeDesc = description.trim().slice(0, 320);
  const canonicalPath =
    path || (typeof window !== 'undefined' ? window.location.pathname : '/');
  const canonicalUrl = `https://sekolahaikita.my.id${canonicalPath === '/' ? '/' : canonicalPath}`;
  const safeImage = toAbsoluteUrl(
    imageUrl && !imageUrl.startsWith('firestore-asset:')
      ? imageUrl
      : INSTITUTIONAL_OFFICIAL_LOGO_URL,
  );

  document.title = safeTitle;

  const setMeta = (selector: string, content: string) => {
    const el = document.querySelector(selector);
    if (el) el.setAttribute('content', content);
  };

  setMeta('meta[name="description"]', safeDesc);
  setMeta('meta[property="og:title"]', safeTitle);
  setMeta('meta[property="og:description"]', safeDesc);
  setMeta('meta[property="og:url"]', canonicalUrl);
  setMeta('meta[property="og:image"]', safeImage);
  setMeta('meta[name="twitter:title"]', safeTitle);
  setMeta('meta[name="twitter:description"]', safeDesc);
  setMeta('meta[name="twitter:image"]', safeImage);

  const canonicalEl = document.querySelector('link[rel="canonical"]');
  if (canonicalEl) {
    canonicalEl.setAttribute('href', canonicalUrl);
  }

  if (structuredData) {
    let ldScript = document.querySelector('script[type="application/ld+json"]');
    if (!ldScript) {
      ldScript = document.createElement('script');
      ldScript.setAttribute('type', 'application/ld+json');
      document.head.appendChild(ldScript);
    }
    ldScript.textContent = JSON.stringify(structuredData);
  }
}
