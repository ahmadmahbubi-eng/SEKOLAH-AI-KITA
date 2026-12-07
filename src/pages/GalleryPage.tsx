import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ExternalLink, PlayCircle } from 'lucide-react';
import {
  DemoAppPreviewVisual,
  extractDisplayDomain,
} from '../components/landing/DemoAppGallerySection';
import { SiteFooter } from '../components/layout/SiteFooter';
import { SiteHeader } from '../components/layout/SiteHeader';
import { DEFAULT_DEMO_APPS, DEFAULT_WEBSITE_SETTINGS } from '../lib/defaults';
import {
  DEFAULT_INSTITUTION_PROFILE,
  PORTFOLIO_GALLERY_CATEGORIES,
} from '../lib/institutionalDefaults';
import { trackMetaViewDemoApp } from '../lib/metaPixel';
import {
  fetchInstitutionProfile,
  fetchPublicDemoApps,
  fetchWebsiteSettings,
  isSafeHttpUrl,
} from '../lib/sakitaService';
import { applyPageSeo, SEO_DEFAULTS } from '../lib/seo';
import type { DemoAppItem, InstitutionProfile, WebsiteSettings } from '../types';

interface GalleryPageProps {
  navigate: (path: string) => void;
}

type PortfolioCategory = (typeof PORTFOLIO_GALLERY_CATEGORIES)[number];

function mapItemToPortfolioCategory(item: DemoAppItem): PortfolioCategory {
  const cat = (item.category || '').trim();
  const exact = PORTFOLIO_GALLERY_CATEGORIES.find(
    (c) => c.toLowerCase() === cat.toLowerCase(),
  );
  if (exact) return exact;

  const lower = cat.toLowerCase();
  if (lower.includes('landing')) return 'Landing Page';
  if (lower.includes('website') || lower.includes('web ')) return 'Website';
  if (lower.includes('desain') || lower.includes('gambar') || lower.includes('poster')) {
    return 'Desain & Gambar';
  }
  if (lower.includes('video') || lower.includes('animasi') || lower.includes('motion')) {
    return 'Video & Animasi';
  }
  if (lower.includes('buku') || lower.includes('e-book') || lower.includes('ebook')) {
    return 'Buku & E-book';
  }
  if (lower.includes('agent') || lower.includes('automation') || lower.includes('otomatisasi')) {
    return 'AI Agent & Automation';
  }
  if (lower.includes('karya digital')) return 'Karya Digital Lainnya';
  return 'Aplikasi';
}

export function GalleryPage({ navigate }: GalleryPageProps) {
  const [settings, setSettings] = useState<WebsiteSettings>(DEFAULT_WEBSITE_SETTINGS);
  const [profile, setProfile] = useState<InstitutionProfile>(DEFAULT_INSTITUTION_PROFILE);
  const [items, setItems] = useState<DemoAppItem[]>(DEFAULT_DEMO_APPS);
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | PortfolioCategory>('Semua');

  useEffect(() => {
    let active = true;
    async function load() {
      const [webSettings, dbProfile, dbApps] = await Promise.all([
        fetchWebsiteSettings().catch(() => DEFAULT_WEBSITE_SETTINGS),
        fetchInstitutionProfile().catch(() => DEFAULT_INSTITUTION_PROFILE),
        fetchPublicDemoApps().catch(() => DEFAULT_DEMO_APPS),
      ]);
      if (!active) return;
      setSettings(webSettings);
      setProfile(dbProfile);
      if (dbApps.length > 0) setItems(dbApps);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    applyPageSeo({
      title: SEO_DEFAULTS.gallery.title,
      description: SEO_DEFAULTS.gallery.description,
      path: '/galeri',
      imageUrl: profile.institutionalCoverUrl,
    });
  }, [profile.institutionalCoverUrl]);

  // Only published items with a valid live URL (never show unpublished / Coming Soon items)
  const publishedItems = useMemo(
    () =>
      items
        .filter(
          (app) => app.isVisible && app.status === 'demo_tersedia' && isSafeHttpUrl(app.demoUrl),
        )
        .sort((a, b) => a.orderNumber - b.orderNumber),
    [items],
  );

  // Dynamically show ONLY categories that actually have published works
  const availableCategories = useMemo(() => {
    const present = new Set<PortfolioCategory>();
    publishedItems.forEach((item) => {
      present.add(mapItemToPortfolioCategory(item));
    });
    return PORTFOLIO_GALLERY_CATEGORIES.filter((cat) => present.has(cat));
  }, [publishedItems]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'Semua') return publishedItems;
    return publishedItems.filter(
      (item) => mapItemToPortfolioCategory(item) === selectedCategory,
    );
  }, [publishedItems, selectedCategory]);

  return (
    <div className="min-h-screen bg-[#080F1D] text-[#F8FAFC]">
      <SiteHeader
        navigate={navigate}
        activeRoute="galeri"
        logoUrl={settings.logoUrl}
        brandName={settings.brandName || 'SAKITA'}
      />

      <main>
        {/* Header */}
        <section className="border-b border-slate-800/80 bg-[#0B192E] py-14 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#D4B77C]">
              GALERI KARYA SAKITA · {publishedItems.length} KARYA AKTIF
            </p>
            <h1 className="mt-2 max-w-3xl font-display text-3xl font-bold tracking-tight text-[#FFFFFF] sm:text-5xl [text-wrap:balance]">
              Belajar AI, Menghasilkan Karya Nyata.
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
              Kumpulan aplikasi dan karya digital nyata yang dapat dibuka serta dicoba langsung.
              Seluruh pratinjau diambil dari tautan demo aktif tanpa rekayasa.
            </p>

            {availableCategories.length > 1 && (
              <div className="mt-8 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('Semua')}
                  className={`h-9 rounded-lg border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    selectedCategory === 'Semua'
                      ? 'border-[#D4B77C] bg-[#D4B77C] text-[#0B192E]'
                      : 'border-slate-700 bg-[#081324] text-[#CBD5E1] hover:border-slate-500 hover:text-white'
                  }`}
                >
                  Semua ({publishedItems.length})
                </button>
                {availableCategories.map((cat) => {
                  const count = publishedItems.filter(
                    (i) => mapItemToPortfolioCategory(i) === cat,
                  ).length;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`h-9 rounded-lg border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        selectedCategory === cat
                          ? 'border-[#D4B77C] bg-[#D4B77C] text-[#0B192E]'
                          : 'border-slate-700 bg-[#081324] text-[#CBD5E1] hover:border-slate-500 hover:text-white'
                      }`}
                    >
                      {cat} ({count})
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Gallery Grid */}
        <section className="py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredItems.map((app) => {
                const domain = extractDisplayDomain(app.demoUrl, app.domain);
                const portfolioCat = mapItemToPortfolioCategory(app);
                const hasVideo = isSafeHttpUrl(app.videoPreviewUrl || '');

                return (
                  <article
                    key={app.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0B192E] transition-colors hover:border-[#D4B77C]/45"
                  >
                    <DemoAppPreviewVisual
                      name={app.name}
                      domain={domain}
                      screenshotUrl={app.screenshotUrl}
                      ogImageUrl={app.ogImageUrl}
                      faviconUrl={app.faviconUrl}
                      icon={app.icon}
                      category={app.category}
                    />

                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-mono font-semibold tracking-wider text-[#D4B77C] uppercase">
                          {portfolioCat}
                        </span>
                        <span className="truncate text-[#94A3B8]">{app.category}</span>
                      </div>

                      <h2 className="mt-2 font-display text-lg font-bold text-[#FFFFFF]">
                        {app.name}
                      </h2>
                      {app.subtitle && (
                        <p className="mt-0.5 text-xs font-medium text-[#94A3B8]">{app.subtitle}</p>
                      )}
                      <p className="mt-2.5 flex-1 text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
                        {app.description}
                      </p>

                      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-800 pt-4">
                        <a
                          href={app.demoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() =>
                            trackMetaViewDemoApp({
                              appName: app.name,
                              appCategory: app.category,
                            })
                          }
                          className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#D4B77C] px-4 text-xs font-bold text-[#0B192E] transition-colors hover:bg-[#E2C994] whitespace-nowrap"
                        >
                          <span>Coba Demo</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>

                        {hasVideo && (
                          <a
                            href={app.videoPreviewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-700 px-3 text-xs font-semibold text-[#F8FAFC] transition-colors hover:border-[#D4B77C] hover:text-[#D4B77C] whitespace-nowrap"
                          >
                            <PlayCircle className="h-3.5 w-3.5" />
                            <span>Video</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Footer CTA */}
            <div className="mt-14 flex flex-col items-start justify-between gap-5 rounded-2xl border border-slate-800 bg-[#0B192E] p-6 sm:flex-row sm:items-center sm:p-8">
              <div>
                <h2 className="font-display text-xl font-bold text-[#FFFFFF]">
                  Ingin Belajar Membangun Karya Digital Sendiri?
                </h2>
                <p className="mt-1.5 text-sm text-[#CBD5E1]">
                  Pelajari alur lengkapnya bersama mentor praktisi di program pelatihan SAKITA.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/pelatihan')}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#D4B77C] px-5 text-sm font-bold text-[#0B192E] transition-colors hover:bg-[#E2C994] whitespace-nowrap"
              >
                <span>Lihat Program Pelatihan</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter
        navigate={navigate}
        settings={settings}
        whatsappNumber={profile.contactWhatsapp || settings.whatsappNumber}
      />
    </div>
  );
}
