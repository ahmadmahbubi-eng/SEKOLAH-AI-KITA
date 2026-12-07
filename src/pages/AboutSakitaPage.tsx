import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Code2,
  Compass,
  ExternalLink,
  Film,
  Globe,
  GraduationCap,
  Layers,
  Megaphone,
  Mic,
  Palette,
  Workflow,
} from 'lucide-react';
import { ResolvedAssetImage } from '../components/ResolvedAssetImage';
import { SiteFooter } from '../components/layout/SiteFooter';
import { SiteHeader } from '../components/layout/SiteHeader';
import { ToolBrandLogo } from '../components/landing/ToolBrandLogo';
import {
  DEFAULT_WEBSITE_SETTINGS,
  OFFICIAL_PRIMARY_TRAINER_PHOTO,
} from '../lib/defaults';
import {
  AI_TOOL_CATEGORY_LABELS,
  DEFAULT_AI_TOOLS,
  DEFAULT_INSTITUTION_PROFILE,
  DEFAULT_LEARNING_TRACKS,
  LEARNING_PATH_STAGES,
  PROGRAM_TYPE_OPTIONS,
} from '../lib/institutionalDefaults';
import {
  fetchInstitutionProfile,
  fetchPublicAiTools,
  fetchPublicLearningTracks,
  fetchPublicPrograms,
  fetchPublicTrainers,
  fetchWebsiteSettings,
  isSafeHttpUrl,
} from '../lib/sakitaService';
import { applyPageSeo, SEO_DEFAULTS } from '../lib/seo';
import type {
  AiToolCategory,
  AiToolItem,
  InstitutionProfile,
  LearningTrack,
  Program,
  TrainerProfile,
  WebsiteSettings,
} from '../types';

interface AboutSakitaPageProps {
  navigate: (path: string) => void;
}

const TRACK_ICON_MAP = {
  Code2,
  Globe,
  Palette,
  Film,
  Megaphone,
  BookOpen,
  Workflow,
  Mic,
  GraduationCap,
  Briefcase,
  Layers,
  Compass,
} as const;

const KNOWN_BRAND_KEYWORDS = [
  'chatgpt',
  'openai',
  'ai studio',
  'gemini',
  'lovable',
  'flow',
  'vercel',
  'claude',
  'anthropic',
  'firebase',
  'github',
  'supabase',
  'canva',
];

function hasBuiltInBrandLogo(name: string): boolean {
  const lower = name.toLowerCase();
  return KNOWN_BRAND_KEYWORDS.some((kw) => lower.includes(kw));
}

function getTrackIcon(iconName?: string) {
  if (iconName && iconName in TRACK_ICON_MAP) {
    return TRACK_ICON_MAP[iconName as keyof typeof TRACK_ICON_MAP];
  }
  return Layers;
}

const TOOL_CATEGORY_ORDER: AiToolCategory[] = [
  'assistant_productivity',
  'application_development',
  'creative_multimedia',
];

const PROGRAM_TYPE_LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

export function AboutSakitaPage({ navigate }: AboutSakitaPageProps) {
  const [settings, setSettings] = useState<WebsiteSettings>(DEFAULT_WEBSITE_SETTINGS);
  const [profile, setProfile] = useState<InstitutionProfile>(DEFAULT_INSTITUTION_PROFILE);
  const [tracks, setTracks] = useState<LearningTrack[]>(DEFAULT_LEARNING_TRACKS);
  const [tools, setTools] = useState<AiToolItem[]>(DEFAULT_AI_TOOLS);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [trainers, setTrainers] = useState<TrainerProfile[]>([]);

  useEffect(() => {
    let active = true;
    async function loadAll() {
      const [webSettings, dbProfile, dbTracks, dbTools, dbPrograms, dbTrainers] =
        await Promise.all([
          fetchWebsiteSettings().catch(() => DEFAULT_WEBSITE_SETTINGS),
          fetchInstitutionProfile().catch(() => DEFAULT_INSTITUTION_PROFILE),
          fetchPublicLearningTracks().catch(() => DEFAULT_LEARNING_TRACKS),
          fetchPublicAiTools().catch(() => DEFAULT_AI_TOOLS),
          fetchPublicPrograms().catch(() => [] as Program[]),
          fetchPublicTrainers().catch(() => [] as TrainerProfile[]),
        ]);
      if (!active) return;
      setSettings(webSettings);
      setProfile(dbProfile);
      setTracks(dbTracks.length > 0 ? dbTracks : DEFAULT_LEARNING_TRACKS);
      setTools(dbTools.length > 0 ? dbTools : DEFAULT_AI_TOOLS);
      setPrograms(dbPrograms);
      setTrainers(dbTrainers);
    }
    void loadAll();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    applyPageSeo({
      title: SEO_DEFAULTS.about.title,
      description: SEO_DEFAULTS.about.description,
      path: '/tentang',
      imageUrl: profile.institutionalCoverUrl,
    });
  }, [profile.institutionalCoverUrl]);

  const activePrograms = useMemo(
    () => programs.filter((p) => p.status === 'open' || p.status === 'upcoming'),
    [programs],
  );

  const visibleTracks = useMemo(
    () =>
      tracks
        .filter((t) => t.isActive !== false)
        .sort((a, b) => (a.orderNumber || 99) - (b.orderNumber || 99)),
    [tracks],
  );

  const groupedTools = useMemo(() => {
    const active = tools
      .filter((t) => t.isActive !== false)
      .sort((a, b) => (a.orderNumber || 99) - (b.orderNumber || 99));
    return TOOL_CATEGORY_ORDER.map((cat) => ({
      category: cat,
      meta: AI_TOOL_CATEGORY_LABELS[cat],
      items: active.filter((item) => item.category === cat),
    })).filter((group) => group.items.length > 0);
  }, [tools]);

  const founderPhotoUrl = useMemo(() => {
    if (profile.founderPhotoUrl?.trim()) return profile.founderPhotoUrl.trim();
    const founderTrainer = trainers.find((t) =>
      t.fullName.toLowerCase().includes('mahbubi'),
    );
    if (founderTrainer?.photoUrl?.trim()) return founderTrainer.photoUrl.trim();
    if (settings.mentor?.photoUrl?.trim()) return settings.mentor.photoUrl.trim();
    return OFFICIAL_PRIMARY_TRAINER_PHOTO;
  }, [profile.founderPhotoUrl, trainers, settings.mentor?.photoUrl]);

  const getTrackMatchingPrograms = (track: LearningTrack): Program[] => {
    const linkedIds = new Set(track.linkedProgramIds || []);
    return activePrograms.filter(
      (prog) => linkedIds.has(prog.id) || prog.learningTrackId === track.id,
    );
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0B192E]">
      <SiteHeader
        navigate={navigate}
        activeRoute="tentang"
        logoUrl={settings.logoUrl}
        brandName={settings.brandName || 'SAKITA'}
      />

      <main>
        {/* =================================================================
            1. INSTITUTIONAL EDITORIAL HEADER
           ================================================================= */}
        <section className="relative overflow-hidden bg-[#0B192E] py-16 text-[#FFFFFF] sm:py-24">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                'radial-gradient(circle at 82% 18%, rgba(212, 183, 124, 0.22), transparent 46%), radial-gradient(circle at 12% 85%, rgba(37, 99, 235, 0.18), transparent 45%)',
            }}
          />
          <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#D4B77C]">
              <span>{profile.aboutTitle || 'MENGENAL SEKOLAH AI KITA'}</span>
              <span className="h-px w-8 bg-[#D4B77C]/50" aria-hidden="true" />
              <span className="text-[#CBD5E1]">{profile.tagline}</span>
            </div>

            <h1 className="mt-6 max-w-4xl font-display text-3xl font-bold leading-[1.15] tracking-tight text-[#FFFFFF] sm:text-5xl [text-wrap:balance]">
              {(profile.aboutHeadline || DEFAULT_INSTITUTION_PROFILE.aboutHeadline)
                .split('\n')
                .map((line, i) => (
                  <span key={i} className="block">
                    {line}
                  </span>
                ))}
            </h1>

            <div className="mt-8 h-px w-24 bg-[#D4B77C]" aria-hidden="true" />

            <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#CBD5E1] sm:text-lg">
              Platform pendidikan dan pelatihan kecerdasan buatan Indonesia yang dibangun untuk
              melahirkan pembelajar yang paham konsep, terampil praktik, dan mandiri berkarya.
            </p>
          </div>
        </section>

        {/* =================================================================
            2. APA ITU SEKOLAH AI KITA?
           ================================================================= */}
        <section className="border-b border-slate-200/90 bg-[#FFFFFF] py-16 sm:py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#8A6D3B]">
                  01 · Identitas Lembaga
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0B192E] sm:text-3xl [text-wrap:balance]">
                  {profile.whatIsSakitaTitle || 'Apa Itu SEKOLAH AI KITA?'}
                </h2>
                <p className="mt-4 text-xs leading-relaxed text-slate-500">
                  SEKOLAH AI KITA (SAKITA) · Platform Pendidikan &amp; Pelatihan Kecerdasan Buatan.
                </p>
              </div>
              <div className="space-y-4 text-base leading-[1.8] text-slate-700 lg:col-span-8">
                {(profile.whatIsSakitaParagraphs?.length
                  ? profile.whatIsSakitaParagraphs
                  : DEFAULT_INSTITUTION_PROFILE.whatIsSakitaParagraphs
                ).map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            3. MENGAPA SAKITA DIDIRIKAN?
           ================================================================= */}
        <section className="border-b border-slate-200/90 bg-[#F8FAFC] py-16 sm:py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#8A6D3B]">
                  02 · Latar Belakang
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0B192E] sm:text-3xl [text-wrap:balance]">
                  {profile.whyFoundedTitle || 'Mengapa SAKITA Didirikan?'}
                </h2>
                <p className="mt-4 text-xs leading-relaxed text-slate-500">
                  Berangkat dari kepedulian agar setiap ikhtiar belajar benar-benar berbuah
                  pemahaman dan kemandirian.
                </p>
              </div>
              <div className="space-y-4 text-base leading-[1.8] text-slate-700 lg:col-span-8">
                {(profile.whyFoundedParagraphs?.length
                  ? profile.whyFoundedParagraphs
                  : DEFAULT_INSTITUTION_PROFILE.whyFoundedParagraphs
                ).map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            4. FILOSOFI PEMBELAJARAN SAKITA (Midnight Navy + Champagne Gold)
           ================================================================= */}
        <section className="bg-[#0B192E] py-16 text-[#FFFFFF] sm:py-24">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#D4B77C]">
              03 · Filosofi Pembelajaran SAKITA
            </p>
            <h2 className="mt-3 max-w-3xl font-display text-2xl font-bold leading-snug tracking-tight text-[#FFFFFF] sm:text-4xl">
              {(profile.philosophyHeadline || DEFAULT_INSTITUTION_PROFILE.philosophyHeadline)
                .split('\n')
                .map((line, idx) => (
                  <span key={idx} className="block">
                    {line}
                  </span>
                ))}
            </h2>

            <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
              <div className="space-y-4 text-sm leading-[1.85] text-[#CBD5E1] sm:text-base lg:col-span-7">
                {(profile.philosophyParagraphs?.length
                  ? profile.philosophyParagraphs
                  : DEFAULT_INSTITUTION_PROFILE.philosophyParagraphs
                ).map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}

                <div className="mt-6 border-t border-[#D4B77C]/30 pt-5 text-xs leading-relaxed text-[#D4B77C]/95 sm:text-sm">
                  {profile.philosophyNote || DEFAULT_INSTITUTION_PROFILE.philosophyNote}
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-[#D4B77C]/25 bg-[#081324] p-6">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4B77C]">
                    Lima Prinsip Utama
                  </p>
                  <ol className="mt-5 divide-y divide-slate-800/90">
                    {(profile.philosophyPrinciples?.length
                      ? profile.philosophyPrinciples
                      : DEFAULT_INSTITUTION_PROFILE.philosophyPrinciples
                    ).map((item, idx) => (
                      <li key={idx} className="flex items-start gap-4 py-3.5 first:pt-0 last:pb-0">
                        <span className="font-mono text-xs font-bold text-[#D4B77C]">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-sm font-medium leading-relaxed text-[#F8FAFC]">
                          {item}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            5. BIDANG PEMBELAJARAN SAKITA (10 Bidang AI)
           ================================================================= */}
        <section className="border-b border-slate-200/90 bg-[#FFFFFF] py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#8A6D3B]">
                04 · Bidang Pembelajaran SAKITA
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0B192E] sm:text-4xl [text-wrap:balance]">
                Satu Sekolah AI, Banyak Bidang Keahlian.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                SAKITA dirancang sebagai rumah belajar lintas bidang kecerdasan buatan. Peserta
                dapat memulai dari satu keahlian hingga benar-benar dikuasai, lalu berkembang ke
                bidang berikutnya.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-2">
              {visibleTracks.map((track) => {
                const Icon = getTrackIcon(track.icon);
                const matchingPrograms = getTrackMatchingPrograms(track);
                const hasPaidMatch = matchingPrograms.some(
                  (p) => !p.isFree && p.programType !== 'free_zoom_class',
                );
                const hasFreeMatch = matchingPrograms.some(
                  (p) => p.isFree || p.programType === 'free_zoom_class',
                );

                return (
                  <article
                    key={track.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#FFFFFF] p-6 transition-colors hover:border-[#0B192E]/35"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0B192E] text-[#D4B77C]">
                            <Icon className="h-5 w-5" />
                          </span>
                          <div>
                            <p className="font-mono text-[11px] font-bold tracking-[0.14em] text-[#8A6D3B] uppercase">
                              {track.number}. {track.name}
                            </p>
                            <h3 className="mt-0.5 font-display text-base font-bold text-[#0B192E]">
                              {track.fieldTitle}
                            </h3>
                          </div>
                        </div>
                      </div>
                      <p className="mt-4 text-sm leading-relaxed text-slate-600">
                        {track.description}
                      </p>
                    </div>

                    {matchingPrograms.length > 0 && (
                      <div className="mt-5 border-t border-slate-100 pt-4">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              hasPaidMatch
                                ? `/pelatihan?bidang=${encodeURIComponent(track.id)}`
                                : hasFreeMatch
                                  ? '/kelas-gratis'
                                  : '/pelatihan',
                            )
                          }
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B192E] transition-colors hover:text-[#1D4ED8]"
                        >
                          <span>Lihat Kelas Tersedia</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* =================================================================
            6. EKOSISTEM TOOLS AI YANG DIPELAJARI
           ================================================================= */}
        <section className="border-b border-slate-200/90 bg-[#F8FAFC] py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#8A6D3B]">
                05 · Ekosistem Teknologi
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0B192E] sm:text-4xl [text-wrap:balance]">
                Ekosistem Tools AI yang Dipelajari.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                SAKITA tidak terikat pada satu platform tunggal. Peserta dilatih memahami pola
                kerja berbagai tools AI sesuai fungsinya agar tetap adaptif mengikuti perkembangan
                teknologi.
              </p>
            </div>

            <div className="mt-10 space-y-8">
              {groupedTools.map((group) => (
                <div
                  key={group.category}
                  className="rounded-2xl border border-slate-200 bg-[#FFFFFF] p-6 sm:p-8"
                >
                  <div className="border-b border-slate-200 pb-4">
                    <p className="font-mono text-xs font-bold tracking-[0.16em] text-[#8A6D3B] uppercase">
                      {group.meta.code}. {group.meta.title}
                    </p>
                    <p className="mt-1 text-sm text-slate-600">{group.meta.subtitle}</p>
                  </div>

                  <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {group.items.map((tool) => {
                      const hasUploadedLogo = Boolean(tool.logoUrl?.trim());
                      const hasOfficialVector = !hasUploadedLogo && hasBuiltInBrandLogo(tool.name);
                      const hasSafeUrl = isSafeHttpUrl(tool.officialUrl);

                      return (
                        <div
                          key={tool.id}
                          className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-[#F8FAFC] p-4"
                        >
                          <div>
                            <div className="flex items-center gap-3">
                              {hasUploadedLogo ? (
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white p-1.5">
                                  <ResolvedAssetImage
                                    src={tool.logoUrl}
                                    alt={`Logo ${tool.name}`}
                                    className="h-full w-full object-contain"
                                  />
                                </div>
                              ) : hasOfficialVector ? (
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0B192E]">
                                  <ToolBrandLogo name={tool.name} />
                                </div>
                              ) : (
                                <div className="flex h-10 min-w-[2.5rem] shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white px-2.5 font-mono text-xs font-bold tracking-wider text-[#0B192E]">
                                  {tool.name
                                    .split(/\s+/)
                                    .slice(0, 2)
                                    .map((w) => w[0])
                                    .join('')
                                    .toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0">
                                <h3 className="truncate font-display text-sm font-bold text-[#0B192E]">
                                  {tool.name}
                                </h3>
                              </div>
                            </div>
                            <p className="mt-3 text-xs leading-relaxed text-slate-600">
                              {tool.description}
                            </p>
                          </div>

                          {hasSafeUrl && (
                            <div className="mt-3 pt-2">
                              <a
                                href={tool.officialUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 transition-colors hover:text-[#0B192E]"
                              >
                                <span>Situs Resmi</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-6 text-xs leading-relaxed text-slate-500">
              Catatan: Seluruh nama produk, logo, dan merek dagang di atas merupakan hak milik
              masing-masing pemilik resminya dan digunakan oleh SEKOLAH AI KITA semata-mata untuk
              keperluan edukasi dan pengenalan ekosistem teknologi AI tanpa klaim afiliasi resmi.
            </p>
          </div>
        </section>

        {/* =================================================================
            7. PROGRAM PEMBELAJARAN SAKITA (5 Jenis Program A–E)
           ================================================================= */}
        <section className="border-b border-slate-200/90 bg-[#FFFFFF] py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#8A6D3B]">
                06 · Ragam Format Belajar
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0B192E] sm:text-4xl [text-wrap:balance]">
                Program Pembelajaran SAKITA.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                SEKOLAH AI KITA menyelenggarakan berbagai format pembelajaran yang dapat dipilih
                sesuai tahap belajar, kebutuhan profesi, maupun rencana pengembangan lembaga.
              </p>
            </div>

            <div className="mt-10 divide-y divide-slate-200 border-y border-slate-200">
              {PROGRAM_TYPE_OPTIONS.map((item, idx) => (
                <div
                  key={item.value}
                  className="grid grid-cols-1 gap-3 py-6 sm:grid-cols-12 sm:items-baseline"
                >
                  <div className="flex items-baseline gap-3 sm:col-span-5">
                    <span className="font-mono text-xs font-bold text-[#8A6D3B]">
                      {PROGRAM_TYPE_LETTERS[idx]}.
                    </span>
                    <h3 className="font-display text-base font-bold text-[#0B192E] sm:text-lg">
                      {item.label}
                    </h3>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-600 sm:col-span-7">
                    {item.shortDesc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =================================================================
            8. LEARNING PATH SAKITA (5 Tahap)
           ================================================================= */}
        <section className="bg-[#0B192E] py-16 text-[#FFFFFF] sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#D4B77C]">
                07 · Alur Kemajuan Pembelajar
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#FFFFFF] sm:text-4xl">
                Learning Path SAKITA.
              </h2>
            </div>

            <ol className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-5">
              {LEARNING_PATH_STAGES.map((item) => (
                <li
                  key={item.step}
                  className="flex flex-col rounded-xl border border-[#D4B77C]/25 bg-[#081324] p-5"
                >
                  <span className="font-mono text-xs font-bold text-[#D4B77C]">{item.step}</span>
                  <h3 className="mt-3 font-display text-base font-bold tracking-wide text-[#FFFFFF]">
                    {item.stage}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1]">
                    {item.description}
                  </p>
                </li>
              ))}
            </ol>

            <p className="mt-8 border-t border-[#D4B77C]/25 pt-6 text-center font-display text-base font-semibold text-[#D4B77C] sm:text-lg">
              &ldquo;Setiap kelas adalah langkah kemajuan, bukan sekadar pengulangan.&rdquo;
            </p>
          </div>
        </section>

        {/* =================================================================
            9. KEUNGGULAN PEMBELAJARAN SAKITA (7 Poin)
           ================================================================= */}
        <section className="border-b border-slate-200/90 bg-[#FFFFFF] py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#8A6D3B]">
                08 · Standar Pembelajaran
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0B192E] sm:text-4xl">
                {profile.advantagesTitle || 'Mengapa Belajar Bersama SAKITA?'}
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {(profile.advantages?.length
                ? profile.advantages
                : DEFAULT_INSTITUTION_PROFILE.advantages
              ).map((adv, idx) => (
                <div
                  key={`${adv.title}-${idx}`}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5"
                >
                  <span className="font-mono text-xs font-bold text-[#8A6D3B]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <h3 className="mt-2 font-display text-sm font-bold tracking-wide text-[#0B192E]">
                    {adv.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {adv.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =================================================================
            10. VISI & MISI SAKITA
           ================================================================= */}
        <section className="border-b border-slate-200/90 bg-[#F8FAFC] py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <div className="h-full rounded-2xl bg-[#0B192E] p-7 text-[#FFFFFF] sm:p-8">
                  <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#D4B77C]">
                    Visi SAKITA
                  </p>
                  <div className="mt-4 h-px w-12 bg-[#D4B77C]" aria-hidden="true" />
                  <p className="mt-6 font-display text-xl font-bold leading-relaxed text-[#FFFFFF] sm:text-2xl">
                    {profile.vision || DEFAULT_INSTITUTION_PROFILE.vision}
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="rounded-2xl border border-slate-200 bg-[#FFFFFF] p-7 sm:p-8">
                  <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#8A6D3B]">
                    Misi SAKITA
                  </p>
                  <ol className="mt-5 divide-y divide-slate-200/80">
                    {(profile.missions?.length
                      ? profile.missions
                      : DEFAULT_INSTITUTION_PROFILE.missions
                    ).map((mission, idx) => (
                      <li key={idx} className="flex items-start gap-4 py-3.5 first:pt-0 last:pb-0">
                        <span className="font-mono text-xs font-bold text-[#8A6D3B]">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-sm leading-relaxed text-slate-700 sm:text-base">
                          {mission}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            11. PROFIL FOUNDER SAKITA
           ================================================================= */}
        <section className="border-b border-slate-200/90 bg-[#FFFFFF] py-16 sm:py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[#0B192E]">
                  <div className="aspect-[4/5] w-full overflow-hidden bg-[#0B192E]">
                    <ResolvedAssetImage
                      src={founderPhotoUrl}
                      alt={profile.founderName || 'Ahmad Mahbubi Ansori, S.H., M.Pd.'}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="border-t border-[#D4B77C]/25 bg-[#0B192E] p-5 text-[#FFFFFF]">
                    <p className="font-display text-base font-bold text-[#FFFFFF]">
                      {profile.founderName || DEFAULT_INSTITUTION_PROFILE.founderName}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-[#D4B77C]">
                      {profile.founderRole || DEFAULT_INSTITUTION_PROFILE.founderRole}
                    </p>
                    <p className="mt-1 text-xs text-[#CBD5E1]">
                      {profile.founderProfession || DEFAULT_INSTITUTION_PROFILE.founderProfession}
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#8A6D3B]">
                  {profile.founderLabel || 'MEET OUR FOUNDER'}
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0B192E] sm:text-4xl">
                  {profile.founderTitle || 'Mengenal Founder SAKITA'}
                </h2>
                <p className="mt-2 text-sm font-semibold text-slate-600">
                  {profile.founderName || DEFAULT_INSTITUTION_PROFILE.founderName} ·{' '}
                  {profile.founderProfession || DEFAULT_INSTITUTION_PROFILE.founderProfession}
                </p>

                <div className="mt-6 space-y-4 text-sm leading-[1.85] text-slate-700 sm:text-base">
                  {(profile.founderBioParagraphs?.length
                    ? profile.founderBioParagraphs
                    : DEFAULT_INSTITUTION_PROFILE.founderBioParagraphs
                  ).map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            12. PESAN DARI FOUNDER (Editorial Essay + Pull Quote)
           ================================================================= */}
        <section className="border-b border-slate-200/90 bg-[#F8FAFC] py-16 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#8A6D3B]">
              Catatan Pendiri
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0B192E] sm:text-3xl">
              {profile.founderMessageTitle || 'Pesan dari Founder'}
            </h2>

            <div className="mt-7 space-y-4 text-base leading-[1.85] text-slate-700">
              {(profile.founderMessageParagraphs?.length
                ? profile.founderMessageParagraphs
                : DEFAULT_INSTITUTION_PROFILE.founderMessageParagraphs
              ).map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            {(profile.founderMessageQuote || DEFAULT_INSTITUTION_PROFILE.founderMessageQuote) && (
              <blockquote className="my-10 border-y border-[#D4B77C] py-7 text-center">
                <p className="font-display text-xl font-semibold leading-relaxed text-[#0B192E] sm:text-2xl [text-wrap:balance]">
                  &ldquo;
                  {profile.founderMessageQuote || DEFAULT_INSTITUTION_PROFILE.founderMessageQuote}
                  &rdquo;
                </p>
                <footer className="mt-4 text-xs font-semibold tracking-wide text-[#8A6D3B] uppercase">
                  {profile.founderName || DEFAULT_INSTITUTION_PROFILE.founderName} —{' '}
                  {profile.founderRole || DEFAULT_INSTITUTION_PROFILE.founderRole}
                </footer>
              </blockquote>
            )}
          </div>
        </section>

        {/* =================================================================
            13. CTA PENUTUP
           ================================================================= */}
        <section className="bg-[#0B192E] py-16 text-[#FFFFFF] sm:py-24">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#D4B77C]">
              SEKOLAH AI KITA · {profile.tagline}
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#FFFFFF] sm:text-4xl [text-wrap:balance]">
              {profile.closingTitle || 'Mari Bertumbuh Bersama SAKITA.'}
            </h2>

            <div className="mx-auto mt-6 max-w-2xl space-y-3 text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
              {(profile.closingParagraphs?.length
                ? profile.closingParagraphs
                : DEFAULT_INSTITUTION_PROFILE.closingParagraphs
              ).map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>

            <p className="mt-8 font-display text-xl font-bold text-[#D4B77C] sm:text-2xl">
              {(profile.closingHeadline || DEFAULT_INSTITUTION_PROFILE.closingHeadline)
                .split('\n')
                .map((line, idx) => (
                  <span key={idx} className="block">
                    {line}
                  </span>
                ))}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/pelatihan')}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#D4B77C] px-6 text-sm font-bold text-[#0B192E] transition-colors hover:bg-[#E2C994] whitespace-nowrap"
              >
                <span>Lihat Program Pelatihan</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/kelas-gratis')}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#D4B77C]/50 bg-transparent px-6 text-sm font-semibold text-[#FFFFFF] transition-colors hover:border-[#D4B77C] hover:bg-[#D4B77C]/10 whitespace-nowrap"
              >
                <span>Ikuti Kelas Gratis</span>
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
