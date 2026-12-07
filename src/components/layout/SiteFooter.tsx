import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { BrandMark } from '../BrandMark';
import { LegalModal } from '../landing/LegalModal';
import { DEFAULT_WEBSITE_SETTINGS } from '../../lib/defaults';
import { toWhatsappLink } from '../../lib/format';
import { trackMetaContact } from '../../lib/metaPixel';
import type { WebsiteSettings } from '../../types';

interface SiteFooterProps {
  navigate: (path: string) => void;
  settings?: WebsiteSettings;
  whatsappNumber?: string;
}

export function SiteFooter({
  navigate,
  settings = DEFAULT_WEBSITE_SETTINGS,
  whatsappNumber = '0851-2163-4560',
}: SiteFooterProps) {
  const [legalDialog, setLegalDialog] = useState<'privacy' | 'terms' | null>(null);
  const waHref = toWhatsappLink(
    whatsappNumber || settings.whatsappNumber || '085121634560',
    "Assalamu'alaikum Admin SAKITA, saya ingin bertanya mengenai program pembelajaran di SEKOLAH AI KITA.",
  );

  const go = (path: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <>
      <footer className="border-t border-slate-800/80 bg-[#071120] py-12 text-[#CBD5E1]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
            {/* Brand & Institutional Identity */}
            <div className="md:col-span-5">
              <BrandMark
                logoUrl={settings.logoUrl}
                brandName="SEKOLAH AI KITA (SAKITA)"
                variant="dark"
              />
              <p className="mt-3 text-xs font-semibold tracking-[0.14em] text-[#D4B77C] uppercase">
                Belajar. Berkarya. Menghasilkan.
              </p>
              <p className="mt-2.5 max-w-md text-sm leading-relaxed text-slate-400">
                Platform pendidikan dan pelatihan kecerdasan buatan (AI) Indonesia yang membantu
                masyarakat belajar sampai paham, berlatih sampai mampu, dan berkarya sampai mandiri.
              </p>
              <div className="mt-4">
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackMetaContact({ source: 'institutional_footer_wa' })}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-400 transition-colors hover:text-emerald-300"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>WhatsApp Resmi: {whatsappNumber || '0851-2163-4560'}</span>
                </a>
              </div>
            </div>

            {/* Navigation */}
            <div className="md:col-span-4">
              <p className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
                Ekosistem SAKITA
              </p>
              <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-slate-400">
                <li>
                  <a href="/" onClick={go('/')} className="transition-colors hover:text-white">
                    Beranda
                  </a>
                </li>
                <li>
                  <a href="/tentang" onClick={go('/tentang')} className="transition-colors hover:text-white">
                    Mengenal SAKITA
                  </a>
                </li>
                <li>
                  <a href="/pelatihan" onClick={go('/pelatihan')} className="transition-colors hover:text-white">
                    Program Pelatihan
                  </a>
                </li>
                <li>
                  <a href="/kelas-gratis" onClick={go('/kelas-gratis')} className="transition-colors hover:text-white">
                    Kelas Gratis
                  </a>
                </li>
                <li>
                  <a href="/galeri" onClick={go('/galeri')} className="transition-colors hover:text-white">
                    Galeri Karya
                  </a>
                </li>
                <li>
                  <a href="/kontak" onClick={go('/kontak')} className="transition-colors hover:text-white">
                    Kontak
                  </a>
                </li>
              </ul>
            </div>

            {/* Legal & Portal */}
            <div className="md:col-span-3">
              <p className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
                Informasi &amp; Portal
              </p>
              <ul className="mt-3 space-y-2 text-sm text-slate-400">
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalDialog('privacy')}
                    className="transition-colors hover:text-white"
                  >
                    Kebijakan Privasi
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalDialog('terms')}
                    className="transition-colors hover:text-white"
                  >
                    Syarat &amp; Ketentuan
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/admin/login')}
                    className="transition-colors hover:text-[#D4B77C]"
                  >
                    Login Admin
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-slate-800/80 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} SEKOLAH AI KITA (SAKITA). Seluruh hak cipta dilindungi.</p>
            <p>https://sekolahaikita.my.id</p>
          </div>
        </div>
      </footer>

      <LegalModal
        open={legalDialog === 'privacy'}
        title="Kebijakan Privasi — SEKOLAH AI KITA (SAKITA)"
        content={settings.privacyPolicy}
        onClose={() => setLegalDialog(null)}
      />
      <LegalModal
        open={legalDialog === 'terms'}
        title="Syarat dan Ketentuan"
        content={settings.termsConditions}
        onClose={() => setLegalDialog(null)}
      />
    </>
  );
}
