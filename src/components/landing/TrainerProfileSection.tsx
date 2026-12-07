import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  Blocks,
  BookOpen,
  Briefcase,
  Calendar,
  Check,
  Clapperboard,
  Clock,
  Compass,
  Cpu,
  ExternalLink,
  FolderKanban,
  Globe,
  GraduationCap,
  Layers,
  MapPin,
  Quote,
  Terminal,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { ResolvedAssetImage } from '../ResolvedAssetImage';
import { getToolBrandVisual, ToolBrandLogo } from './ToolBrandLogo';
import {
  DEFAULT_PRIMARY_TRAINER,
  DEFAULT_TRAINER_SECTION_ORDER,
  DEFAULT_TRAINER_SECTION_VISIBILITY,
} from '../../lib/defaults';
import { isSafeHttpUrl } from '../../lib/sakitaService';
import type { Program, TrainerProfile, TrainerSectionKey } from '../../types';

interface TrainerProfileSectionProps {
  trainers: TrainerProfile[];
  activeProgram: Program;
  moduleCount: number;
  onRegister: () => void;
  previewMode?: boolean;
  onModalChange?: (open: boolean) => void;
}

const EXPERTISE_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Cpu,
  Layers,
  Terminal,
  Blocks,
  GraduationCap,
  Clapperboard,
  Briefcase,
  Compass,
  BookOpen,
  Globe,
  Award,
  FolderKanban,
};

const PRIMARY_SUMMARY_BIO =
  'Praktisi pendidikan, pimpinan pesantren, advokat, penulis, dan motivator yang mendalami Artificial Intelligence (AI) serta penerapannya dalam pengembangan aplikasi digital, transformasi pendidikan, dan inovasi bisnis.';

function getInitials(name: string): string {
  const clean = name
    .replace(/,.*$/, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (clean.length === 0) return 'SK';
  if (clean.length === 1) return clean[0].slice(0, 2).toUpperCase();
  return `${clean[0][0]}${clean[1][0]}`.toUpperCase();
}

function isFacelessRepresentativeTrainer(trainer: TrainerProfile): boolean {
  return (
    trainer.id === 'bunda-yasir' ||
    trainer.fullName.toLowerCase().includes('bunda yasir')
  );
}

/**
 * Respectful faceless veiled Muslimah (hijab + cadar) silhouette illustration
 * in Midnight Navy & Champagne Gold. Contains zero facial features or eyes.
 */
function FacelessMuslimahAvatar() {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-end overflow-hidden bg-gradient-to-b from-[#0E2042] via-[#091630] to-[#060E1F]">
      {/* Subtle AI geometric aura */}
      <svg
        viewBox="0 0 240 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Ilustrasi representatif muslimah berhijab dan bercadar tanpa fitur wajah"
        className="h-full w-full"
      >
        <defs>
          <radialGradient id="sakitaGoldGlow" cx="50%" cy="32%" r="55%">
            <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.22" />
            <stop offset="65%" stopColor="#22D3EE" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#07152D" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="sakitaKhimarGrad" x1="120" y1="52" x2="120" y2="295" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#122852" />
            <stop offset="55%" stopColor="#0A1833" />
            <stop offset="100%" stopColor="#060F22" />
          </linearGradient>
          <linearGradient id="sakitaNiqabGrad" x1="120" y1="115" x2="120" y2="205" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0E2044" />
            <stop offset="100%" stopColor="#081329" />
          </linearGradient>
        </defs>

        <rect width="240" height="300" fill="url(#sakitaGoldGlow)" />

        {/* Subtle minimalist AI constellation nodes in background */}
        <g stroke="#D4AF37" strokeOpacity="0.24" strokeWidth="1">
          <circle cx="120" cy="112" r="78" strokeDasharray="3 6" />
          <line x1="36" y1="68" x2="66" y2="92" />
          <line x1="204" y1="68" x2="174" y2="92" />
        </g>
        <g fill="#D4AF37" fillOpacity="0.5">
          <circle cx="36" cy="68" r="2.2" />
          <circle cx="204" cy="68" r="2.2" />
          <circle cx="192" cy="138" r="1.8" />
          <circle cx="48" cy="138" r="1.8" />
        </g>

        {/* Modest flowing khimar / syar'i hijab outer silhouette */}
        <path
          d="M120 56 C86 56 64 82 60 120 C56 156 44 218 32 296 L208 296 C196 218 184 156 180 120 C176 82 154 56 120 56 Z"
          fill="url(#sakitaKhimarGrad)"
          stroke="#D4AF37"
          strokeOpacity="0.5"
          strokeWidth="1.4"
        />

        {/* Soft inner hijab framing arc (zero face/eye detail — pure smooth silhouette) */}
        <path
          d="M120 74 C96 74 80 94 80 124 C80 156 96 182 120 182 C144 182 160 156 160 124 C160 94 144 74 120 74 Z"
          fill="#071226"
          stroke="#D4AF37"
          strokeOpacity="0.32"
          strokeWidth="1.1"
        />

        {/* Smooth modest niqab / cadar veil drape — completely faceless */}
        <path
          d="M78 122 Q120 130 162 122 L166 178 Q120 206 74 178 Z"
          fill="url(#sakitaNiqabGrad)"
          stroke="#D4AF37"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />

        {/* Delicate gold drape folds on shoulder */}
        <path
          d="M74 180 C62 214 54 252 48 296"
          stroke="#D4AF37"
          strokeOpacity="0.28"
          strokeWidth="1.1"
        />
        <path
          d="M166 180 C178 214 186 252 192 296"
          stroke="#D4AF37"
          strokeOpacity="0.28"
          strokeWidth="1.1"
        />
        <path
          d="M84 210 Q120 228 156 210"
          stroke="#D4AF37"
          strokeOpacity="0.3"
          strokeWidth="1.1"
        />
      </svg>

      {/* Transparent Representative Label */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#050C1B] via-[#050C1B]/85 to-transparent px-2 pb-2 pt-5 text-center">
        <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-[#EBD077]/90">
          Ilustrasi Representatif
        </span>
      </div>
    </div>
  );
}

function getMentorBioSummary(trainer: TrainerProfile): {
  shortBio: string;
  fullBioParagraphs: string[];
} {
  const bioParagraphs = (trainer.bio || '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const isDefaultPrimaryBio =
    trainer.id === DEFAULT_PRIMARY_TRAINER.id &&
    (!trainer.bio || trainer.bio.trim() === DEFAULT_PRIMARY_TRAINER.bio.trim());

  const shortBio = isDefaultPrimaryBio
    ? PRIMARY_SUMMARY_BIO
    : bioParagraphs[0] || '';

  return {
    shortBio,
    fullBioParagraphs: bioParagraphs,
  };
}

function hasExpandedProfileContent(trainer: TrainerProfile): boolean {
  const { fullBioParagraphs } = getMentorBioSummary(trainer);
  return (
    fullBioParagraphs.length > 1 ||
    (trainer.expertise?.length ?? 0) > 0 ||
    (trainer.background?.length ?? 0) > 0 ||
    (trainer.tools?.length ?? 0) > 0 ||
    (trainer.portfolio?.length ?? 0) > 0 ||
    (trainer.whyLearnPoints?.length ?? 0) > 0 ||
    Boolean(trainer.personalStatement?.trim())
  );
}

export function TrainerProfileSection({
  trainers,
  activeProgram,
  moduleCount,
  onRegister,
  previewMode = false,
  onModalChange,
}: TrainerProfileSectionProps) {
  const [modalTrainerId, setModalTrainerId] = useState<string | null>(null);

  const modalTrainer =
    modalTrainerId ? trainers.find((t) => t.id === modalTrainerId) || null : null;
  const modalOpen = Boolean(modalTrainer);

  useEffect(() => {
    onModalChange?.(modalOpen);
    return () => {
      onModalChange?.(false);
    };
  }, [modalOpen, onModalChange]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalTrainerId(null);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalOpen]);

  if (!trainers || trainers.length === 0) return null;

  const isSingle = trainers.length === 1;
  const gridColsClass =
    trainers.length === 2
      ? 'grid-cols-1 lg:grid-cols-2'
      : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3';

  const renderModalSubsection = (trainer: TrainerProfile, key: TrainerSectionKey) => {
    const visibility = {
      ...DEFAULT_TRAINER_SECTION_VISIBILITY,
      ...(trainer.sectionVisibility || {}),
    };
    if (!visibility[key]) return null;

    switch (key) {
      case 'expertise': {
        if (!trainer.expertise || trainer.expertise.length === 0) return null;
        return (
          <div key="expertise" className="border-t border-white/10 pt-6">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D4AF37]">
                  {trainer.expertiseTitle || 'Areas of Expertise'}
                </p>
                <h4 className="mt-1 font-display text-lg font-bold text-white sm:text-xl">
                  {trainer.expertiseSubtitle || 'Kompetensi dan Bidang Keahlian'}
                </h4>
              </div>
              <span className="text-xs text-slate-400 tabular-nums">
                {trainer.expertise.length} Bidang Keahlian
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {trainer.expertise.map((item, idx) => {
                const IconComp = EXPERTISE_ICON_MAP[item.icon] || Cpu;
                return (
                  <div
                    key={item.id || `${item.title}-${idx}`}
                    className="rounded-xl border border-white/10 bg-[#0B1C3A]/75 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2563EB]/35 bg-[#1246A0]/25 text-[#93C5FD]">
                        <IconComp className="h-4 w-4" />
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <h5 className="mt-3 font-display text-sm font-semibold text-white">
                      {item.title}
                    </h5>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300/90">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      case 'background': {
        if (!trainer.background || trainer.background.length === 0) return null;
        return (
          <div key="background" className="border-t border-white/10 pt-6">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D4AF37]">
              {trainer.backgroundTitle || 'Professional Background'}
            </p>
            <h4 className="mt-1 font-display text-lg font-bold text-white sm:text-xl">
              {trainer.backgroundSubtitle || 'Riwayat Aktivitas & Peran Profesional'}
            </h4>
            <ol className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {trainer.background.map((role, idx) => (
                <li
                  key={`${role}-${idx}`}
                  className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#07152D]/75 px-3.5 py-3 text-xs font-medium leading-relaxed text-slate-200 sm:text-[13px]"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#D4AF37]/40 bg-[#D4AF37]/10 font-mono text-[10px] font-semibold text-[#D4AF37] tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span>{role}</span>
                </li>
              ))}
            </ol>
          </div>
        );
      }

      case 'tools': {
        if (!trainer.tools || trainer.tools.length === 0) return null;
        return (
          <div key="tools" className="border-t border-white/10 pt-6">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D4AF37]">
              Tools & Technologies
            </p>
            <h4 className="mt-1 font-display text-lg font-bold text-white sm:text-xl">
              {trainer.toolsTitle || 'Powered by Modern AI Technologies'}
            </h4>
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {trainer.tools.map((tool, idx) => {
                const visual = getToolBrandVisual(tool);
                return (
                  <div
                    key={`${tool}-${idx}`}
                    className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0B1C3A]/75 px-3 py-2.5"
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${visual.badgeClass}`}
                    >
                      <ToolBrandLogo name={tool} />
                    </span>
                    <div className="min-w-0">
                      <span className="block truncate text-xs font-semibold text-white">
                        {tool}
                      </span>
                      <span className="block truncate font-mono text-[10px] text-slate-400">
                        {visual.subtitle}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            {trainer.toolsDisclaimer && (
              <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                {trainer.toolsDisclaimer}
              </p>
            )}
          </div>
        );
      }

      case 'portfolio': {
        if (!trainer.portfolio || trainer.portfolio.length === 0) return null;
        return (
          <div key="portfolio" className="border-t border-white/10 pt-6">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D4AF37]">
              {trainer.portfolioTitle || 'From Knowledge to Real Innovation'}
            </p>
            <h4 className="mt-1 font-display text-lg font-bold text-white sm:text-xl">
              {trainer.portfolioSubtitle || 'Bukan Sekadar Teori, tetapi Karya Nyata.'}
            </h4>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {trainer.portfolio.map((item) => {
                const validDemo = isSafeHttpUrl(item.demoUrl);
                return (
                  <article
                    key={item.id}
                    className="flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0B1C3A]/75"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden border-b border-white/10 bg-[#07152D]">
                      <ResolvedAssetImage
                        src={item.screenshotUrl}
                        alt={`Screenshot ${item.name}`}
                        className="h-full w-full object-cover"
                        fallback={
                          <div className="flex h-full w-full flex-col items-center justify-center bg-[#07152D] p-4 text-center">
                            <FolderKanban className="h-6 w-6 text-[#D4AF37]/75" />
                            <p className="mt-1.5 text-xs font-medium text-slate-300">{item.name}</p>
                          </div>
                        }
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <h5 className="font-display text-sm font-bold text-white">{item.name}</h5>
                      {item.description && (
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">
                          {item.description}
                        </p>
                      )}
                      {validDemo && (
                        <a
                          href={item.demoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#2563EB]/60 bg-[#1246A0]/35 px-3 text-xs font-semibold text-white hover:border-[#D4AF37]/60"
                        >
                          <span>Lihat Demo</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        );
      }

      case 'whyLearn': {
        if (
          (!trainer.whyLearnPoints || trainer.whyLearnPoints.length === 0) &&
          !trainer.whyLearnNarrative?.trim()
        ) {
          return null;
        }
        return (
          <div key="whyLearn" className="border-t border-white/10 pt-6">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D4AF37]">
              Mengapa Belajar Bersama Mentor Ini?
            </p>
            <h4 className="mt-1 font-display text-lg font-bold text-white sm:text-xl">
              {trainer.whyLearnTitle || 'Belajar dari Praktisi yang Memahami Kebutuhan Anda'}
            </h4>
            {trainer.whyLearnNarrative && (
              <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                {trainer.whyLearnNarrative}
              </p>
            )}
            {trainer.whyLearnPoints && trainer.whyLearnPoints.length > 0 && (
              <ul className="mt-3.5 space-y-2">
                {trainer.whyLearnPoints.map((point, idx) => (
                  <li
                    key={`${point}-${idx}`}
                    className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-[#07152D]/70 px-4 py-3 text-xs font-medium leading-relaxed text-white sm:text-sm"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      }

      case 'statement': {
        if (!trainer.personalStatement?.trim()) return null;
        return (
          <figure
            key="statement"
            className="mt-6 rounded-2xl border border-[#D4AF37]/30 bg-gradient-to-br from-[#0F2650]/75 via-[#0A1A38]/90 to-[#07152D] p-5 text-center sm:p-7"
          >
            <span className="mx-auto inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#D4AF37]">
              <Quote className="h-4 w-4" />
            </span>
            <blockquote className="mt-4 font-display text-base font-medium leading-relaxed text-white sm:text-lg [text-wrap:balance]">
              “{trainer.personalStatement}”
            </blockquote>
            <figcaption className="mt-4 text-xs font-semibold text-[#D4AF37]">
              — {trainer.personalStatementAuthor || trainer.fullName}
            </figcaption>
          </figure>
        );
      }

      case 'slogan': {
        if (
          (!trainer.sloganLines || trainer.sloganLines.length === 0) &&
          !trainer.sloganEnglish?.trim()
        ) {
          return null;
        }
        return (
          <div key="slogan" className="mt-6 border-y border-white/10 py-5 text-center">
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
              {trainer.sloganLines.map((line, idx) => (
                <span
                  key={`${line}-${idx}`}
                  className="inline-flex items-center gap-3 font-display text-sm font-bold text-white sm:text-base"
                >
                  <span>{line}</span>
                  {idx < trainer.sloganLines.length - 1 && (
                    <span className="text-[#D4AF37]/60" aria-hidden="true">
                      ·
                    </span>
                  )}
                </span>
              ))}
            </div>
            {trainer.sloganEnglish && (
              <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4AF37]">
                {trainer.sloganEnglish}
              </p>
            )}
          </div>
        );
      }

      case 'cta': {
        const isClosed = activeProgram.status !== 'open';
        return (
          <div
            key="cta"
            className="mt-6 rounded-2xl border border-[#22D3EE]/30 bg-gradient-to-br from-[#0F244A]/80 to-[#07152D] p-5 text-center sm:p-6"
          >
            <h4 className="font-display text-lg font-bold text-white sm:text-xl [text-wrap:balance]">
              {trainer.ctaHeadline ||
                'Belajar Langsung Bersama Praktisi AI melalui Proyek Aplikasi Nyata.'}
            </h4>
            <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
              {trainer.ctaSubheadline ||
                'Ikuti sesi praktik intensif Sekolah AI Kita (SAKITA) untuk membangun solusi digital sesuai kebutuhan Anda.'}
            </p>
            <div className="mt-4">
              <button
                type="button"
                disabled={isClosed && !previewMode}
                onClick={() => {
                  setModalTrainerId(null);
                  onRegister();
                }}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#22D3EE] px-6 text-xs font-bold text-[#080F1D] transition-all hover:bg-[#22D3EE]/90 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
              >
                <span>{trainer.ctaButtonLabel || 'Daftar Pelatihan SAKITA'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 border-t border-white/10 pt-3.5 text-[11px] text-slate-300">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3 w-3 text-[#D4AF37]" />
                {activeProgram.dateLabel}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3 text-[#D4AF37]" />
                {activeProgram.location}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3 text-[#D4AF37]" />
                {activeProgram.durationLabel}
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Layers className="h-3 w-3 text-[#D4AF37]" />
                {moduleCount} Proyek
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Users className="h-3 w-3 text-[#D4AF37]" />
                Maks. {activeProgram.quota} Peserta
              </span>
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  const renderSingleWideCard = (trainer: TrainerProfile) => {
    const { shortBio } = getMentorBioSummary(trainer);
    const visibility = {
      ...DEFAULT_TRAINER_SECTION_VISIBILITY,
      ...(trainer.sectionVisibility || {}),
    };
    const showDetailBtn = hasExpandedProfileContent(trainer);

    return (
      <div className="mt-6 rounded-2xl border border-white/12 bg-gradient-to-b from-[#0C1E3E]/85 to-[#081630]/95 p-4 shadow-[0_20px_50px_-24px_rgba(3,10,25,0.85)] sm:p-6 lg:p-7">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="mx-auto w-full max-w-[240px] sm:max-w-[270px] lg:col-span-4 lg:max-w-[300px]">
            <div className="overflow-hidden rounded-2xl border border-[#D4AF37]/35 bg-[#0A1B38] p-1.5">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-[#07152D]">
                {!trainer.photoUrl && isFacelessRepresentativeTrainer(trainer) ? (
                  <FacelessMuslimahAvatar />
                ) : (
                  <ResolvedAssetImage
                    src={trainer.photoUrl}
                    alt={`${trainer.fullName} — ${trainer.titlePrimary}`}
                    loading="lazy"
                    className="h-full w-full object-cover object-top"
                    fallback={
                      isFacelessRepresentativeTrainer(trainer) ? (
                        <FacelessMuslimahAvatar />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#1246A0]/45 via-[#0A1C3C] to-[#07152D] px-5 text-center">
                          <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[#D4AF37]/45 bg-[#07152D]/85 font-display text-2xl font-bold text-[#D4AF37]">
                            {getInitials(trainer.fullName)}
                          </div>
                          <p className="mt-3 font-display text-sm font-bold text-white">
                            {trainer.fullName}
                          </p>
                        </div>
                      )
                    }
                  />
                )}
                {!( !trainer.photoUrl && isFacelessRepresentativeTrainer(trainer) ) && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#07152D]/70 to-transparent"
                  />
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-8">
            {trainer.roleBadge && (
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D4AF37]">
                {trainer.roleBadge}
              </p>
            )}
            <h3
              className="mt-1 font-display font-bold tracking-tight text-white"
              style={{ fontSize: 'clamp(1.5rem, 2.6vw, 2.25rem)', lineHeight: 1.15 }}
            >
              {trainer.fullName}
            </h3>

            {trainer.titlePrimary && (
              <p className="mt-1.5 font-display text-base font-semibold text-[#22D3EE] sm:text-lg">
                {trainer.titlePrimary}
              </p>
            )}

            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-300 sm:text-sm">
              {trainer.titleSecondary && <span className="font-medium">{trainer.titleSecondary}</span>}
              {trainer.titleSecondary && trainer.pillarsLabel && (
                <span className="text-white/25" aria-hidden="true">
                  ·
                </span>
              )}
              {trainer.pillarsLabel && (
                <span className="font-mono text-[11px] tracking-[0.12em] text-[#D4AF37]">
                  {trainer.pillarsLabel}
                </span>
              )}
            </div>

            {trainer.headline && (
              <p className="mt-4 font-display text-base font-bold leading-snug text-white sm:text-lg">
                {trainer.headline}
              </p>
            )}

            {shortBio && (
              <p className="mt-3 text-sm leading-relaxed text-slate-300">{shortBio}</p>
            )}

            {visibility.tools && trainer.tools && trainer.tools.length > 0 && (
              <div className="mt-4 border-t border-white/10 pt-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Ekosistem AI yang Dipraktikkan
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  {trainer.tools.map((tool, idx) => {
                    const visual = getToolBrandVisual(tool);
                    return (
                      <div
                        key={`${tool}-${idx}`}
                        className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#07152D]/80 px-2.5 py-1.5"
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-md border ${visual.badgeClass} [&_svg]:h-3.5 [&_svg]:w-3.5`}
                        >
                          <ToolBrandLogo name={tool} />
                        </span>
                        <span className="text-xs font-medium text-slate-200">{tool}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {showDetailBtn && (
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setModalTrainerId(trainer.id)}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/55 bg-[#D4AF37]/12 px-5 text-xs font-bold tracking-wide text-[#F8FAFC] transition-colors hover:border-[#D4AF37] hover:bg-[#D4AF37]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] sm:text-sm"
                >
                  <UserRound className="h-4 w-4 text-[#D4AF37]" />
                  <span>Lihat Profil Lengkap</span>
                </button>
                {(trainer.expertise?.length ?? 0) > 0 && (
                  <span className="text-xs text-slate-400">
                    Biodata, riwayat peran &amp; {trainer.expertise.length} bidang keahlian
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      id={previewMode ? undefined : 'pemateri'}
      aria-labelledby="trainer-section-heading"
      className="relative overflow-hidden border-b border-slate-800/80 bg-[#07152D] py-8 sm:py-10 lg:py-14"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-[#1246A0]/20 blur-[90px]"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
              TIM MENTOR SAKITA
            </p>
            <h2
              id="trainer-section-heading"
              className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl"
            >
              Kenali Mentor SAKITA
            </h2>
            <p className="mt-1.5 text-sm text-slate-300 sm:text-base">
              Belajar Langsung Bersama Praktisi AI
            </p>
          </div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-slate-400 tabular-nums">
            {trainers.length} Mentor Aktif
          </p>
        </div>

        {/* Single vs Multi-Mentor Editorial Grid */}
        {isSingle ? (
          renderSingleWideCard(trainers[0])
        ) : (
          <div className={`mt-6 grid gap-5 lg:gap-6 ${gridColsClass}`}>
            {trainers.map((trainer) => {
              const { shortBio } = getMentorBioSummary(trainer);
              const visibility = {
                ...DEFAULT_TRAINER_SECTION_VISIBILITY,
                ...(trainer.sectionVisibility || {}),
              };
              const showDetailBtn = hasExpandedProfileContent(trainer);

              return (
                <article
                  key={trainer.id}
                  className="flex flex-col rounded-2xl border border-white/12 bg-gradient-to-b from-[#0C1E3E]/85 to-[#081630]/95 p-5 shadow-[0_20px_50px_-24px_rgba(3,10,25,0.85)] transition-colors hover:border-[#22D3EE]/35 sm:p-6"
                >
                  {/* Top Identity Block */}
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
                    <div className="mx-auto w-36 shrink-0 sm:mx-0 sm:w-32 md:w-36">
                      <div className="overflow-hidden rounded-2xl border border-[#D4AF37]/35 bg-[#0A1B38] p-1">
                        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-[#07152D]">
                          {!trainer.photoUrl && isFacelessRepresentativeTrainer(trainer) ? (
                            <FacelessMuslimahAvatar />
                          ) : (
                            <ResolvedAssetImage
                              src={trainer.photoUrl}
                              alt={`${trainer.fullName} — ${trainer.titlePrimary}`}
                              loading="lazy"
                              className="h-full w-full object-cover object-top"
                              fallback={
                                isFacelessRepresentativeTrainer(trainer) ? (
                                  <FacelessMuslimahAvatar />
                                ) : (
                                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#1246A0]/45 via-[#0A1C3C] to-[#07152D] px-3 text-center">
                                    <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#D4AF37]/45 bg-[#07152D]/85 font-display text-xl font-bold text-[#D4AF37]">
                                      {getInitials(trainer.fullName)}
                                    </div>
                                  </div>
                                )
                              }
                            />
                          )}
                          {!(!trainer.photoUrl && isFacelessRepresentativeTrainer(trainer)) && (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#07152D]/70 to-transparent"
                            />
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="min-w-0 flex-1 text-center sm:text-left">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#D4AF37]">
                        {trainer.roleBadge ||
                          (trainer.isPrimary ? 'FOUNDER & LEAD MENTOR' : 'AI MENTOR')}
                      </p>
                      <h3 className="mt-1 font-display text-xl font-bold leading-tight tracking-tight text-white sm:text-2xl">
                        {trainer.fullName}
                      </h3>
                      {trainer.titlePrimary && (
                        <p className="mt-1 font-display text-sm font-semibold text-[#22D3EE] sm:text-base">
                          {trainer.titlePrimary}
                        </p>
                      )}
                      {trainer.titleSecondary && (
                        <p className="mt-1 text-xs font-medium text-slate-300 sm:text-sm">
                          {trainer.titleSecondary}
                        </p>
                      )}
                      {trainer.pillarsLabel && (
                        <p className="mt-1.5 font-mono text-[10px] tracking-[0.12em] text-[#D4AF37]/90">
                          {trainer.pillarsLabel}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Bio & Headline */}
                  <div className="mt-4 flex-1 border-t border-white/10 pt-4">
                    {trainer.headline && (
                      <p className="font-display text-sm font-bold leading-snug text-white sm:text-base">
                        {trainer.headline}
                      </p>
                    )}
                    {shortBio && (
                      <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                        {shortBio}
                      </p>
                    )}

                    {/* Compact AI Tools Strip (only when configured) */}
                    {visibility.tools && trainer.tools && trainer.tools.length > 0 && (
                      <div className="mt-4">
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                          Ekosistem AI
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {trainer.tools.slice(0, 5).map((tool, idx) => {
                            const visual = getToolBrandVisual(tool);
                            return (
                              <div
                                key={`${tool}-${idx}`}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#07152D]/80 px-2 py-1"
                              >
                                <span
                                  className={`flex h-5 w-5 items-center justify-center rounded border ${visual.badgeClass} [&_svg]:h-3 [&_svg]:w-3`}
                                >
                                  <ToolBrandLogo name={tool} />
                                </span>
                                <span className="text-[11px] font-medium text-slate-200">
                                  {tool}
                                </span>
                              </div>
                            );
                          })}
                          {trainer.tools.length > 5 && (
                            <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                              +{trainer.tools.length - 5} lainnya
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Action Footer */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                    {showDetailBtn ? (
                      <button
                        type="button"
                        onClick={() => setModalTrainerId(trainer.id)}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-4 text-xs font-bold tracking-wide text-[#F8FAFC] transition-colors hover:border-[#D4AF37] hover:bg-[#D4AF37]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
                      >
                        <UserRound className="h-3.5 w-3.5 text-[#D4AF37]" />
                        <span>Lihat Profil Lengkap</span>
                      </button>
                    ) : (
                      <span className="text-xs font-medium text-slate-400">
                        Mentor Praktisi SAKITA
                      </span>
                    )}
                    {(trainer.expertise?.length ?? 0) > 0 && (
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {trainer.expertise.length} Bidang Keahlian
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Full Profile Responsive Modal */}
        {modalTrainer && (() => {
          const { fullBioParagraphs } = getMentorBioSummary(modalTrainer);
          const order: TrainerSectionKey[] =
            modalTrainer.sectionOrder && modalTrainer.sectionOrder.length > 0
              ? modalTrainer.sectionOrder
              : DEFAULT_TRAINER_SECTION_ORDER;

          return (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="trainer-modal-title"
              onClick={() => setModalTrainerId(null)}
              className="fixed inset-0 z-50 flex items-end justify-center bg-[#040914]/85 p-0 backdrop-blur-sm sm:items-center sm:p-4"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl border border-slate-700/90 bg-[#091731] shadow-2xl sm:rounded-2xl"
              >
                {/* Sticky Modal Header */}
                <div className="flex items-center justify-between gap-4 border-b border-white/10 bg-[#071328] px-5 py-4 sm:px-6">
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
                      Profil Lengkap Mentor SAKITA
                    </p>
                    <h3
                      id="trainer-modal-title"
                      className="truncate font-display text-base font-bold text-white sm:text-lg"
                    >
                      {modalTrainer.fullName}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModalTrainerId(null)}
                    aria-label="Tutup profil lengkap mentor"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0F172A] px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-[#22D3EE] hover:text-[#22D3EE]"
                  >
                    <X className="h-4 w-4" />
                    <span>Tutup</span>
                  </button>
                </div>

                {/* Scrollable Modal Body */}
                <div className="overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
                  {/* Identity Summary inside Modal */}
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <div className="h-24 w-20 shrink-0 overflow-hidden rounded-xl border border-[#D4AF37]/40 bg-[#07152D]">
                      <ResolvedAssetImage
                        src={modalTrainer.photoUrl}
                        alt={modalTrainer.fullName}
                        className="h-full w-full object-cover object-top"
                        fallback={
                          <div className="flex h-full w-full items-center justify-center font-display text-lg font-bold text-[#D4AF37]">
                            {getInitials(modalTrainer.fullName)}
                          </div>
                        }
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-lg font-bold text-white sm:text-xl">
                        {modalTrainer.fullName}
                      </p>
                      {modalTrainer.titlePrimary && (
                        <p className="mt-0.5 text-sm font-semibold text-[#22D3EE]">
                          {modalTrainer.titlePrimary}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-slate-300">
                        {[modalTrainer.titleSecondary, modalTrainer.pillarsLabel]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                      {modalTrainer.subheadline && (
                        <p className="mt-2.5 text-xs font-medium leading-relaxed text-slate-200 sm:text-sm">
                          {modalTrainer.subheadline}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Full Biography Paragraphs */}
                  {fullBioParagraphs.length > 0 && (
                    <div className="mt-5 space-y-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
                      {fullBioParagraphs.map((paragraph, idx) => (
                        <p key={idx}>{paragraph}</p>
                      ))}
                    </div>
                  )}

                  {/* Configured Trainer Subsections */}
                  <div className="mt-6 space-y-6">
                    {order.map((key) => renderModalSubsection(modalTrainer, key))}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </section>
  );
}
