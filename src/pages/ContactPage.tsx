import { useEffect, useState } from 'react';
import { ArrowUpRight, Globe, MessageCircle } from 'lucide-react';
import { SiteFooter } from '../components/layout/SiteFooter';
import { SiteHeader } from '../components/layout/SiteHeader';
import { DEFAULT_WEBSITE_SETTINGS } from '../lib/defaults';
import { toWhatsappLink } from '../lib/format';
import {
  CONTACT_INQUIRY_OPTIONS,
  DEFAULT_INSTITUTION_PROFILE,
} from '../lib/institutionalDefaults';
import { trackMetaContact } from '../lib/metaPixel';
import { fetchInstitutionProfile, fetchWebsiteSettings } from '../lib/sakitaService';
import { applyPageSeo, SEO_DEFAULTS } from '../lib/seo';
import type { InstitutionProfile, WebsiteSettings } from '../types';

interface ContactPageProps {
  navigate: (path: string) => void;
}

export function ContactPage({ navigate }: ContactPageProps) {
  const [settings, setSettings] = useState<WebsiteSettings>(DEFAULT_WEBSITE_SETTINGS);
  const [profile, setProfile] = useState<InstitutionProfile>(DEFAULT_INSTITUTION_PROFILE);

  useEffect(() => {
    let active = true;
    async function load() {
      const [webSettings, dbProfile] = await Promise.all([
        fetchWebsiteSettings().catch(() => DEFAULT_WEBSITE_SETTINGS),
        fetchInstitutionProfile().catch(() => DEFAULT_INSTITUTION_PROFILE),
      ]);
      if (!active) return;
      setSettings(webSettings);
      setProfile(dbProfile);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    applyPageSeo({
      title: SEO_DEFAULTS.contact.title,
      description: SEO_DEFAULTS.contact.description,
      path: '/kontak',
      imageUrl: profile.institutionalCoverUrl,
    });
  }, [profile.institutionalCoverUrl]);

  const officialWhatsapp = profile.contactWhatsapp || settings.whatsappNumber || '0851-2163-4560';
  const officialWebsite = profile.contactWebsite || 'https://sekolahaikita.my.id';

  return (
    <div className="min-h-screen bg-[#080F1D] text-[#F8FAFC]">
      <SiteHeader
        navigate={navigate}
        activeRoute="kontak"
        logoUrl={settings.logoUrl}
        brandName={settings.brandName || 'SAKITA'}
      />

      <main>
        {/* Header */}
        <section className="border-b border-slate-800/80 bg-[#0B192E] py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#D4B77C]">
              KONTAK &amp; KERJA SAMA SAKITA
            </p>
            <h1 className="mt-2 max-w-3xl font-display text-3xl font-bold tracking-tight text-[#FFFFFF] sm:text-5xl [text-wrap:balance]">
              {profile.contactTitle || 'Mari Bertumbuh Bersama SAKITA.'}
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
              Pilih topik konsultasi atau rencana kerja sama di bawah ini untuk langsung terhubung
              dengan WhatsApp Resmi SEKOLAH AI KITA.
            </p>

            {/* Verified Official Channels Only */}
            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:max-w-2xl">
              <a
                href={toWhatsappLink(
                  officialWhatsapp,
                  "Assalamu'alaikum Admin SAKITA, saya ingin mendapatkan informasi mengenai SEKOLAH AI KITA.",
                )}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackMetaContact({ source: 'contact_page_official_wa' })}
                className="flex items-center gap-3.5 rounded-xl border border-slate-700/80 bg-[#081324] p-4 transition-colors hover:border-emerald-500/60"
              >
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                  <MessageCircle className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold tracking-wider text-[#94A3B8] uppercase">
                    WhatsApp Resmi SAKITA
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-[#FFFFFF]">
                    {officialWhatsapp}
                  </p>
                </div>
              </a>

              <a
                href={officialWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3.5 rounded-xl border border-slate-700/80 bg-[#081324] p-4 transition-colors hover:border-[#D4B77C]/60"
              >
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#D4B77C]/15 text-[#D4B77C]">
                  <Globe className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold tracking-wider text-[#94A3B8] uppercase">
                    Website Resmi
                  </p>
                  <p className="mt-0.5 truncate font-mono text-sm font-bold text-[#FFFFFF]">
                    {officialWebsite.replace(/^https?:\/\//, '')}
                  </p>
                </div>
              </a>
            </div>
          </div>
        </section>

        {/* 7 Official Inquiry & Partnership Options */}
        <section className="py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {CONTACT_INQUIRY_OPTIONS.map((option, idx) => {
                const href = toWhatsappLink(officialWhatsapp, option.waMessage);
                return (
                  <article
                    key={option.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0B192E] p-6 transition-colors hover:border-[#D4B77C]/45"
                  >
                    <div>
                      <p className="font-mono text-xs font-bold text-[#D4B77C]">
                        {String(idx + 1).padStart(2, '0')}
                      </p>
                      <h2 className="mt-2 font-display text-lg font-bold text-[#FFFFFF]">
                        {option.title}
                      </h2>
                      <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
                        {option.description}
                      </p>
                    </div>

                    <div className="mt-6 border-t border-slate-800 pt-4">
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => trackMetaContact({ source: `contact_${option.id}` })}
                        className="inline-flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-4 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500 hover:text-[#080F1D]"
                      >
                        <span>Hubungi via WhatsApp</span>
                        <ArrowUpRight className="h-4 w-4 shrink-0" />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter
        navigate={navigate}
        settings={settings}
        whatsappNumber={officialWhatsapp}
      />
    </div>
  );
}
