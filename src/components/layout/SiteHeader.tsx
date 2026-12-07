import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { BrandMark } from '../BrandMark';

export type NavRouteKey = 'beranda' | 'tentang' | 'pelatihan' | 'kelas-gratis' | 'galeri' | 'kontak';

interface SiteHeaderProps {
  navigate: (path: string) => void;
  activeRoute: NavRouteKey;
  logoUrl?: string;
  brandName?: string;
  primaryCtaLabel?: string;
  onPrimaryCtaClick?: () => void;
}

const NAV_ITEMS: Array<{ key: NavRouteKey; path: string; label: string }> = [
  { key: 'beranda', path: '/', label: 'Beranda' },
  { key: 'tentang', path: '/tentang', label: 'Mengenal SAKITA' },
  { key: 'pelatihan', path: '/pelatihan', label: 'Program Pelatihan' },
  { key: 'kelas-gratis', path: '/kelas-gratis', label: 'Kelas Gratis' },
  { key: 'galeri', path: '/galeri', label: 'Galeri Karya' },
  { key: 'kontak', path: '/kontak', label: 'Kontak' },
];

export function SiteHeader({
  navigate,
  activeRoute,
  logoUrl,
  brandName = 'SAKITA',
  primaryCtaLabel = 'Lihat Program Pelatihan',
  onPrimaryCtaClick,
}: SiteHeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (path: string) => {
    setMobileMenuOpen(false);
    navigate(path);
  };

  const handlePrimaryCta = () => {
    setMobileMenuOpen(false);
    if (onPrimaryCtaClick) {
      onPrimaryCtaClick();
    } else {
      navigate('/pelatihan');
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#0B192E]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleNav('/');
          }}
          className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4B77C]"
        >
          <BrandMark logoUrl={logoUrl} brandName={brandName} variant="dark" />
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Navigasi Utama SAKITA"
          className="hidden items-center gap-5 text-sm font-medium lg:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeRoute === item.key;
            return (
              <a
                key={item.key}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.path);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'text-[#FFFFFF] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:bg-[#D4B77C]'
                    : 'text-[#CBD5E1] hover:text-[#FFFFFF]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Trigger */}
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={handlePrimaryCta}
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-[#D4B77C] px-4 text-xs font-bold text-[#0B192E] transition-colors hover:bg-[#E2C994] whitespace-nowrap sm:text-sm"
          >
            {primaryCtaLabel}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700/80 text-[#FFFFFF] transition-colors hover:border-[#D4B77C]/60 lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-800 bg-[#0B192E] px-4 py-3 shadow-xl lg:hidden">
          <nav aria-label="Navigasi Mobile SAKITA" className="flex flex-col gap-1 text-sm font-medium">
            {NAV_ITEMS.map((item) => {
              const isActive = activeRoute === item.key;
              return (
                <a
                  key={item.key}
                  href={item.path}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav(item.path);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-[44px] items-center rounded-lg px-3.5 py-2.5 transition-colors ${
                    isActive
                      ? 'bg-[#D4B77C]/15 font-semibold text-[#D4B77C]'
                      : 'text-[#CBD5E1] hover:bg-white/5 hover:text-[#FFFFFF]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
