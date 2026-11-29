import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  Globe,
  Grid2x2,
  Info,
  X,
} from 'lucide-react';
import { ResolvedAssetImage } from '../ResolvedAssetImage';
import { trackMetaViewDemoApp } from '../../lib/metaPixel';
import { isSafeHttpUrl } from '../../lib/sakitaService';
import type { DemoAppItem } from '../../types';

interface DemoAppGallerySectionProps {
  demoApps: DemoAppItem[];
  onModalChange?: (open: boolean) => void;
}

export function extractDisplayDomain(rawUrl: string, fallbackDomain?: string): string {
  if (fallbackDomain?.trim()) return fallbackDomain.trim();
  try {
    return new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return 'aplikasi.sakita';
  }
}

interface DemoAppPreviewVisualProps {
  name: string;
  domain: string;
  screenshotUrl?: string;
  screenshotDataUrl?: string;
  ogImageUrl?: string;
  faviconUrl?: string;
  compact?: boolean;
  className?: string;
}

/**
 * Displays the real 16:9 front-page screenshot inside a minimalist browser frame.
 * Fallback hierarchy (zero broken images, zero fake/AI screenshots):
 *   1) Real captured/uploaded screenshot (data URL preview or persisted asset)
 *   2) Official Open Graph / Twitter metadata image
 *   3) Premium midnight-navy & champagne-gold card with verified favicon + App Name
 */
export function DemoAppPreviewVisual({
  name,
  domain,
  screenshotUrl = '',
  screenshotDataUrl = '',
  ogImageUrl = '',
  faviconUrl = '',
  compact = false,
  className = '',
}: DemoAppPreviewVisualProps) {
  const [faviconFailed, setFaviconFailed] = useState(false);

  useEffect(() => {
    setFaviconFailed(false);
  }, [faviconUrl]);

  const safeDataUrl =
    screenshotDataUrl && /^data:image\/(png|jpeg|webp);base64,/i.test(screenshotDataUrl)
      ? screenshotDataUrl
      : '';
  const cleanShot = (screenshotUrl || '').trim();
  const cleanOg = (ogImageUrl || '').trim();
  const cleanFavicon = (faviconUrl || '').trim();

  const luxuryFaviconFallback = (
    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0B1730] via-[#0F1E3A] to-[#080F1D] px-4 text-center">
      <div
        className={`flex items-center justify-center rounded-xl border border-[#D4AF37]/35 bg-[#080F1D]/85 shadow-inner ${
          compact ? 'h-8 w-8' : 'h-12 w-12'
        }`}
      >
        {cleanFavicon && !faviconFailed && /^https:\/\/.+/.test(cleanFavicon) ? (
          <img
            src={cleanFavicon}
            alt={`Ikon ${name}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFaviconFailed(true)}
            className={compact ? 'h-4 w-4 rounded object-contain' : 'h-6 w-6 rounded object-contain'}
          />
        ) : (
          <Globe className={compact ? 'h-4 w-4 text-[#22D3EE]' : 'h-6 w-6 text-[#22D3EE]'} />
        )}
      </div>
      {!compact && (
        <>
          <p className="mt-3 line-clamp-1 font-display text-sm font-bold tracking-tight text-[#F8FAFC]">
            {name || 'Aplikasi SAKITA'}
          </p>
          <p className="mt-0.5 line-clamp-1 font-mono text-[11px] text-[#94A3B8]">
            {domain}
          </p>
        </>
      )}
    </div>
  );

  const ogOrFaviconFallback = cleanOg ? (
    <ResolvedAssetImage
      src={cleanOg}
      alt={`Preview ${name}`}
      loading="lazy"
      className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      fallback={luxuryFaviconFallback}
    />
  ) : (
    luxuryFaviconFallback
  );

  return (
    <div
      className={`overflow-hidden rounded-xl border border-slate-700/75 bg-[#080F1D] ${className}`}
    >
      {/* Minimalist Browser Frame Chrome */}
      {!compact && (
        <div className="flex items-center justify-between gap-2 border-b border-slate-800/90 bg-[#0B1426] px-3 py-2">
          <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="h-2 w-2 rounded-full bg-slate-600/80" />
            <span className="h-2 w-2 rounded-full bg-slate-600/80" />
            <span className="h-2 w-2 rounded-full bg-slate-600/80" />
          </div>
          <div className="min-w-0 flex-1 rounded-md border border-slate-800/90 bg-[#080F1D]/90 px-2 py-0.5 text-center font-mono text-[10px] text-[#94A3B8] truncate">
            {domain}
          </div>
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#10B981]" title="Demo Aktif" />
        </div>
      )}

      {/* 16:9 Real Viewport Container */}
      <div className="relative aspect-video w-full overflow-hidden bg-[#080F1D]">
        {safeDataUrl ? (
          <img
            src={safeDataUrl}
            alt={`Tampilan halaman depan ${name}`}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : cleanShot ? (
          <ResolvedAssetImage
            src={cleanShot}
            alt={`Tampilan halaman depan ${name}`}
            loading="lazy"
            className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            fallback={ogOrFaviconFallback}
          />
        ) : (
          ogOrFaviconFallback
        )}
      </div>
    </div>
  );
}

interface GalleryCardProps {
  app: DemoAppItem;
  onOpenDemo: (app: DemoAppItem) => void;
}

function DemoAppCard({ app, onOpenDemo }: GalleryCardProps) {
  const domain = extractDisplayDomain(app.demoUrl, app.domain);
  const summaryText =
    app.description?.trim() ||
    app.ogDescription?.trim() ||
    app.metaDescription?.trim() ||
    app.subtitle?.trim() ||
    '';

  const isBusinessBonus =
    app.category?.toLowerCase().includes('bisnis') ||
    app.category?.toLowerCase().includes('umkm');

  return (
    <article
      className={`group flex h-full flex-col overflow-hidden rounded-2xl border p-3.5 transition-all duration-300 ${
        isBusinessBonus
          ? 'border-[#D4AF37]/40 bg-gradient-to-b from-[#131D34]/95 to-[#0A1324] hover:border-[#D4AF37]/70 hover:shadow-[0_18px_40px_-24px_rgba(212,175,55,0.3)]'
          : 'border-slate-800/90 bg-gradient-to-b from-[#0F1B33]/95 to-[#0A1324] hover:border-[#22D3EE]/55 hover:shadow-[0_18px_40px_-24px_rgba(34,211,238,0.35)]'
      }`}
    >
      {/* Clickable Browser-Framed Real Screenshot */}
      <a
        href={app.demoUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => onOpenDemo(app)}
        aria-label={`Buka demo ${app.name} di tab baru`}
        className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
      >
        <DemoAppPreviewVisual
          name={app.name}
          domain={domain}
          screenshotUrl={app.screenshotUrl}
          ogImageUrl={app.ogImageUrl}
          faviconUrl={app.faviconUrl}
        />
      </a>

      {/* Minimalist App Info & CTA */}
      <div className="mt-3.5 flex flex-1 flex-col">
        <p
          className={`font-mono text-[10px] font-semibold uppercase tracking-[0.12em] truncate ${
            isBusinessBonus ? 'text-[#EBD077]' : 'text-[#94A3B8]'
          }`}
        >
          {isBusinessBonus ? `Bonus · ${app.category}` : app.category || 'Aplikasi Digital'}
        </p>
        <h3 className="mt-1 font-display text-base font-bold tracking-tight text-[#F8FAFC] transition-colors group-hover:text-[#22D3EE]">
          {app.name}
        </h3>
        {summaryText && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#94A3B8]">
            {summaryText}
          </p>
        )}

        <div className="mt-auto pt-4">
          <a
            href={app.demoUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onOpenDemo(app)}
            className={`inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold transition-all whitespace-nowrap ${
              isBusinessBonus
                ? 'bg-gradient-to-r from-[#D4AF37] to-[#E5C55C] text-[#080F1D] hover:brightness-105'
                : 'bg-[#22D3EE] text-[#080F1D] hover:bg-[#22D3EE]/90'
            }`}
          >
            <span>Coba Demo</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </article>
  );
}

export function DemoAppGallerySection({
  demoApps,
  onModalChange,
}: DemoAppGallerySectionProps) {
  const [allAppsModalOpen, setAllAppsModalOpen] = useState(false);

  // STRICT RULE: Only show published applications with a verified demo URL.
  // Zero placeholder, "Segera Hadir", "Coming Soon", or unlinked cards.
  const publishedApps = demoApps
    .filter(
      (app) =>
        app.isVisible &&
        app.status === 'demo_tersedia' &&
        isSafeHttpUrl(app.demoUrl),
    )
    .sort((a, b) => a.orderNumber - b.orderNumber || a.name.localeCompare(b.name));

  const featuredApps = publishedApps.slice(0, 4);
  const extraApps = publishedApps.slice(4);
  const spotlightExtraApp = extraApps[0];
  const hasMoreApps = extraApps.length > 0;

  useEffect(() => {
    onModalChange?.(allAppsModalOpen);
  }, [allAppsModalOpen, onModalChange]);

  useEffect(() => {
    if (!allAppsModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAllAppsModalOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [allAppsModalOpen]);

  const handleOpenDemo = (app: DemoAppItem) => {
    trackMetaViewDemoApp({
      appName: app.name,
      appCategory: app.category || 'Aplikasi Digital',
    });
  };

  if (publishedApps.length === 0) {
    return null;
  }

  return (
    <section
      id="demo-aplikasi"
      className="relative overflow-hidden border-b border-slate-800/80 bg-gradient-to-b from-[#080F1D] via-[#0B1528] to-[#080F1D] py-8 sm:py-10 lg:py-12"
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-[#22D3EE]/6 via-transparent to-transparent"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Luxury Minimalist Header */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#22D3EE]">
              Galeri Aplikasi SAKITA
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl lg:text-4xl [text-wrap:balance]">
              Jelajahi Karya Nyata Kami
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
              Bukan sekadar teori. Coba langsung aplikasi yang dapat kamu pelajari cara
              pembuatannya bersama SEKOLAH AI KITA.
            </p>
          </div>

          {/* Dynamic Published Counter */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="rounded-xl border border-[#22D3EE]/30 bg-[#0F172A]/90 px-4 py-2.5">
              <p className="flex items-center gap-2 font-display text-xs font-bold text-[#F8FAFC] sm:text-sm tabular-nums">
                <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                <span>{publishedApps.length} Aplikasi Demo Tersedia</span>
              </p>
            </div>
            {hasMoreApps && (
              <button
                type="button"
                onClick={() => setAllAppsModalOpen(true)}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#D4AF37]/45 bg-[#0F172A] px-4 text-xs font-bold text-[#EBD077] transition-colors hover:border-[#D4AF37] hover:bg-[#131F36] whitespace-nowrap"
              >
                <Grid2x2 className="h-3.5 w-3.5" />
                <span>Lihat Semua Aplikasi</span>
              </button>
            )}
          </div>
        </div>

        {/* Responsive Real Demo Grid: Desktop 4 / Tablet 2 / Mobile 1 */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {featuredApps.map((app) => (
            <DemoAppCard key={app.id} app={app} onOpenDemo={handleOpenDemo} />
          ))}
        </div>

        {/* Compact Single-Row Extra App Spotlight + "Lihat Semua Aplikasi" (keeps landing page short) */}
        {hasMoreApps && spotlightExtraApp && (
          <div className="mt-4 flex flex-col items-stretch justify-between gap-3.5 rounded-2xl border border-[#D4AF37]/35 bg-gradient-to-r from-[#111B33] via-[#0F172A] to-[#0B1426] p-3.5 sm:flex-row sm:items-center sm:px-5">
            <div className="flex min-w-0 items-center gap-3.5">
              <a
                href={spotlightExtraApp.demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleOpenDemo(spotlightExtraApp)}
                aria-label={`Buka demo ${spotlightExtraApp.name} di tab baru`}
                className="w-24 shrink-0 sm:w-28"
              >
                <DemoAppPreviewVisual
                  name={spotlightExtraApp.name}
                  domain={extractDisplayDomain(spotlightExtraApp.demoUrl, spotlightExtraApp.domain)}
                  screenshotUrl={spotlightExtraApp.screenshotUrl}
                  ogImageUrl={spotlightExtraApp.ogImageUrl}
                  faviconUrl={spotlightExtraApp.faviconUrl}
                  compact
                  className="rounded-lg border-[#D4AF37]/35"
                />
              </a>
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#EBD077]">
                  {spotlightExtraApp.category?.toLowerCase().includes('bisnis') ||
                  spotlightExtraApp.category?.toLowerCase().includes('umkm')
                    ? `Aplikasi Bonus · ${spotlightExtraApp.category}`
                    : `+${extraApps.length} Aplikasi Demo Lainnya`}
                </p>
                <h3 className="mt-0.5 font-display text-sm font-bold text-[#F8FAFC] sm:text-base truncate">
                  {spotlightExtraApp.name}
                  {spotlightExtraApp.subtitle ? (
                    <span className="hidden font-normal text-[#94A3B8] md:inline">
                      {' '}
                      — {spotlightExtraApp.subtitle}
                    </span>
                  ) : null}
                </h3>
                <p className="mt-0.5 line-clamp-1 text-xs text-[#94A3B8]">
                  {spotlightExtraApp.description || spotlightExtraApp.metaDescription}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <a
                href={spotlightExtraApp.demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleOpenDemo(spotlightExtraApp)}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E5C55C] px-4 text-xs font-bold text-[#080F1D] transition-all hover:brightness-105 whitespace-nowrap sm:flex-none"
              >
                <span>Coba Demo</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={() => setAllAppsModalOpen(true)}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#22D3EE]/45 bg-[#080F1D]/90 px-4 text-xs font-bold text-[#22D3EE] transition-colors hover:border-[#22D3EE] whitespace-nowrap sm:flex-none"
              >
                <Grid2x2 className="h-3.5 w-3.5" />
                <span>Lihat Semua ({publishedApps.length})</span>
              </button>
            </div>
          </div>
        )}

        {/* Compact Conversion Strip */}
        <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#22D3EE]/30 bg-gradient-to-r from-[#0F1E3A] via-[#0F172A] to-[#0B162C] p-5 sm:p-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <h3 className="font-display text-lg font-bold tracking-tight text-[#F8FAFC] sm:text-xl">
              Dari Pengguna AI Menjadi{' '}
              <span className="text-[#22D3EE]">Pencipta Solusi Digital.</span>
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
              Bukan hanya memakai aplikasinya, Anda belajar membangun 10 proyek aplikasi nyata
              sendiri untuk lembaga maupun peluang jasa digital.{' '}
              <span className="font-semibold text-[#EBD077]">
                Investasi pelatihan mulai Rp1.950.000.
              </span>
            </p>
          </div>
          <a
            href="#fasilitas"
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#22D3EE] px-5 text-xs font-bold text-[#080F1D] transition-all hover:bg-[#22D3EE]/90 sm:text-sm whitespace-nowrap"
          >
            <span>Saya Ingin Bisa Membuat Aplikasi Ini</span>
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>

        {/* Concise Honest Demo Mode Disclaimer */}
        <div className="mt-3.5 flex items-start gap-2 rounded-xl border border-slate-800/80 bg-[#0F172A]/50 px-4 py-2.5 text-[11px] leading-relaxed text-[#94A3B8] sm:text-xs">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#22D3EE]" />
          <p>
            Seluruh tautan demo terbuka pada tab baru menggunakan data simulasi. Jangan memasukkan
            data pribadi atau informasi keuangan asli saat mencoba demo.
          </p>
        </div>
      </div>

      {/* Full Gallery Modal (only shown when > 4 published apps exist and visitor clicks "Lihat Semua Aplikasi") */}
      {allAppsModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sakita-all-apps-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040812]/85 p-3 backdrop-blur-md sm:p-6"
          onClick={() => setAllAppsModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-[#080F1D] shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-800 px-5 py-4 sm:px-6">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#22D3EE]">
                  Galeri Aplikasi SAKITA · {publishedApps.length} Aplikasi Demo Aktif
                </p>
                <h3
                  id="sakita-all-apps-title"
                  className="mt-0.5 font-display text-lg font-bold text-[#F8FAFC] sm:text-xl"
                >
                  Jelajahi Seluruh Karya Nyata Kami
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAllAppsModalOpen(false)}
                aria-label="Tutup galeri aplikasi"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-[#0F172A] text-slate-300 transition-colors hover:border-[#22D3EE] hover:text-[#22D3EE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {publishedApps.map((app) => (
                  <DemoAppCard key={app.id} app={app} onOpenDemo={handleOpenDemo} />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
