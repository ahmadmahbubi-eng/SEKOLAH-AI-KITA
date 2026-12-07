import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Clock,
  Filter,
  Gift,
  MapPin,
  Users,
  Video,
} from 'lucide-react';
import { ResolvedAssetImage } from '../components/ResolvedAssetImage';
import { SiteFooter } from '../components/layout/SiteFooter';
import { SiteHeader } from '../components/layout/SiteHeader';
import {
  DEFAULT_MERANGIN_FREE_CLASS,
  DEFAULT_PALEMBANG_PROGRAM,
  DEFAULT_PROGRAM,
  DEFAULT_TRAINERS,
  DEFAULT_WEBSITE_SETTINGS,
  getProgramFormatLabel,
  getProgramPackages,
  getProgramStatusLabel,
} from '../lib/defaults';
import { computeRemainingSeats, formatRupiah } from '../lib/format';
import {
  DEFAULT_INSTITUTION_PROFILE,
  DEFAULT_LEARNING_TRACKS,
  PROGRAM_TYPE_OPTIONS,
} from '../lib/institutionalDefaults';
import {
  formatIndoDateShort,
  PALEMBANG_PROGRAM_ID,
  PALEMBANG_PROGRAM_SLUG,
  resolveProgramPackagePricings,
} from '../lib/pricing';
import {
  fetchInstitutionProfile,
  fetchProgramBySlugOrId,
  fetchPublicLearningTracks,
  fetchPublicPrograms,
  fetchPublicTrainers,
  fetchWebsiteSettings,
} from '../lib/sakitaService';
import { applyPageSeo, SEO_DEFAULTS } from '../lib/seo';
import { useServerClock } from '../lib/serverClock';
import type {
  InstitutionProfile,
  LearningTrack,
  Program,
  TrainerProfile,
  WebsiteSettings,
} from '../types';

interface ProgramsCatalogPageProps {
  navigate: (path: string) => void;
  initialTrackId?: string;
}

function getProgramTypeLabel(type?: string): string {
  const found = PROGRAM_TYPE_OPTIONS.find((opt) => opt.value === type);
  return found ? found.label : 'Offline Intensive Bootcamp';
}

export function ProgramsCatalogPage({
  navigate,
  initialTrackId = '',
}: ProgramsCatalogPageProps) {
  const [settings, setSettings] = useState<WebsiteSettings>(DEFAULT_WEBSITE_SETTINGS);
  const [profile, setProfile] = useState<InstitutionProfile>(DEFAULT_INSTITUTION_PROFILE);
  const [programs, setPrograms] = useState<Program[]>([DEFAULT_PROGRAM, DEFAULT_PALEMBANG_PROGRAM]);
  const [freeClasses, setFreeClasses] = useState<Program[]>([DEFAULT_MERANGIN_FREE_CLASS]);
  const [tracks, setTracks] = useState<LearningTrack[]>(DEFAULT_LEARNING_TRACKS);
  const [trainers, setTrainers] = useState<TrainerProfile[]>(DEFAULT_TRAINERS);
  const [formatFilter, setFormatFilter] = useState<'all' | 'online' | 'offline'>('all');
  const [selectedTrackId, setSelectedTrackId] = useState<string>(initialTrackId);

  const serverNowMs = useServerClock();

  useEffect(() => {
    setSelectedTrackId(initialTrackId);
  }, [initialTrackId]);

  useEffect(() => {
    let active = true;
    async function load() {
      const [webSettings, dbProfile, dbPrograms, dbTracks, dbTrainers] = await Promise.all([
        fetchWebsiteSettings().catch(() => DEFAULT_WEBSITE_SETTINGS),
        fetchInstitutionProfile().catch(() => DEFAULT_INSTITUTION_PROFILE),
        fetchPublicPrograms().catch(() => [
          DEFAULT_PROGRAM,
          DEFAULT_PALEMBANG_PROGRAM,
          DEFAULT_MERANGIN_FREE_CLASS,
        ]),
        fetchPublicLearningTracks().catch(() => DEFAULT_LEARNING_TRACKS),
        fetchPublicTrainers().catch(() => DEFAULT_TRAINERS),
      ]);
      if (!active) return;
      setSettings(webSettings);
      setProfile(dbProfile);
      const previewParam = new URLSearchParams(window.location.search).get('preview');
      const wantsDraftPreview =
        previewParam === 'palembang' || previewParam === 'all' || previewParam === 'draft';
      let combined = [...dbPrograms];
      if (wantsDraftPreview) {
        const hasPalembang = combined.some(
          (p) => p.id === PALEMBANG_PROGRAM_ID || p.slug === PALEMBANG_PROGRAM_SLUG,
        );
        if (!hasPalembang) {
          const pal = await fetchProgramBySlugOrId(PALEMBANG_PROGRAM_ID).catch(
            () => DEFAULT_PALEMBANG_PROGRAM,
          );
          if (pal) combined = [...combined, pal];
        }
      }
      const paidOnly = combined
        .filter(
          (p) =>
            p.status !== 'archived' &&
            (p.status !== 'draft' || wantsDraftPreview) &&
            !p.isFree &&
            p.programType !== 'free_zoom_class',
        )
        .sort((a, b) => {
          if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
          if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
          return a.name.localeCompare(b.name);
        });
      setPrograms(paidOnly.length > 0 ? paidOnly : [DEFAULT_PROGRAM]);

      const activeFree = combined
        .filter(
          (p) =>
            p.status !== 'archived' &&
            p.status !== 'draft' &&
            (p.isFree === true || p.programType === 'free_zoom_class'),
        )
        .sort((a, b) => {
          if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
          return a.name.localeCompare(b.name);
        });
      setFreeClasses(activeFree);

      if (dbTracks.length > 0) setTracks(dbTracks);
      if (dbTrainers.length > 0) setTrainers(dbTrainers);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    applyPageSeo({
      title: SEO_DEFAULTS.programs.title,
      description: SEO_DEFAULTS.programs.description,
      path: '/pelatihan',
      imageUrl: profile.institutionalCoverUrl,
    });
  }, [profile.institutionalCoverUrl]);

  const trackById = useMemo(() => new Map(tracks.map((t) => [t.id, t])), [tracks]);
  const trainerById = useMemo(() => new Map(trainers.map((t) => [t.id, t])), [trainers]);

  const activeTracksForFilter = useMemo(() => {
    return tracks
      .filter((t) => t.isActive !== false)
      .sort((a, b) => (a.orderNumber || 99) - (b.orderNumber || 99));
  }, [tracks]);

  const filteredPrograms = useMemo(() => {
    return programs.filter((prog) => {
      const fmt = prog.format || 'offline';
      if (formatFilter === 'offline' && fmt !== 'offline') return false;
      if (formatFilter === 'online' && fmt !== 'online' && fmt !== 'hybrid') return false;
      if (selectedTrackId) {
        const track = trackById.get(selectedTrackId);
        const matchesDirect = prog.learningTrackId === selectedTrackId;
        const matchesLinked = Boolean(track?.linkedProgramIds?.includes(prog.id));
        if (!matchesDirect && !matchesLinked) return false;
      }
      return true;
    });
  }, [programs, formatFilter, selectedTrackId, trackById]);

  const filteredFreeClasses = useMemo(() => {
    if (formatFilter === 'offline') return [];
    return freeClasses.filter((prog) => {
      if (selectedTrackId) {
        const track = trackById.get(selectedTrackId);
        const matchesDirect = prog.learningTrackId === selectedTrackId;
        const matchesLinked = Boolean(track?.linkedProgramIds?.includes(prog.id));
        if (!matchesDirect && !matchesLinked) return false;
      }
      return true;
    });
  }, [freeClasses, formatFilter, selectedTrackId, trackById]);

  const getProgramMentors = (prog: Program): string => {
    if (prog.mentorIds && prog.mentorIds.length > 0) {
      const names = prog.mentorIds
        .map((id) => trainerById.get(id)?.fullName)
        .filter((n): n is string => Boolean(n));
      if (names.length > 0) return names.join(' & ');
    }
    return trainers.map((t) => t.fullName).slice(0, 2).join(' & ');
  };

  const getProgramTrackLabel = (prog: Program): string => {
    if (prog.learningTrackId && trackById.has(prog.learningTrackId)) {
      return trackById.get(prog.learningTrackId)!.name;
    }
    const linked = tracks.find((t) => t.linkedProgramIds?.includes(prog.id));
    return linked ? linked.name : 'SAKITA AI DEVELOPER';
  };

  return (
    <div className="min-h-screen bg-[#080F1D] text-[#F8FAFC]">
      <SiteHeader
        navigate={navigate}
        activeRoute="pelatihan"
        logoUrl={settings.logoUrl}
        brandName={settings.brandName || 'SAKITA'}
      />

      <main>
        {/* Header */}
        <section className="border-b border-slate-800/80 bg-[#0B192E] py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#D4B77C]">
              PROGRAM PELATIHAN SAKITA · MULTI-CITY TRAINING
            </p>
            <h1 className="mt-2 max-w-3xl font-display text-3xl font-bold tracking-tight text-[#FFFFFF] sm:text-4xl [text-wrap:balance]">
              Pilih Kota Pelatihanmu.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
              Satu Kualitas Pembelajaran, Berbagai Pilihan Lokasi. Setiap program memiliki halaman
              detail, jadwal, mentor, kuota, dan promo tersendiri.
            </p>

            {/* Filters */}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    ['all', 'Semua Program'],
                    ['online', 'Online'],
                    ['offline', 'Offline'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFormatFilter(key)}
                    className={`h-10 rounded-lg border px-4 text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
                      formatFilter === key
                        ? 'border-[#D4B77C] bg-[#D4B77C] text-[#0B192E]'
                        : 'border-slate-700 bg-[#081324] text-[#CBD5E1] hover:border-slate-500 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 shrink-0 text-[#D4B77C]" aria-hidden="true" />
                <label htmlFor="bidang-filter" className="sr-only">
                  Filter Bidang Pembelajaran
                </label>
                <select
                  id="bidang-filter"
                  value={selectedTrackId}
                  onChange={(e) => setSelectedTrackId(e.target.value)}
                  className="h-10 rounded-lg border border-slate-700 bg-[#081324] px-3 text-xs font-medium text-[#F8FAFC] focus:border-[#D4B77C] focus:outline-none sm:text-sm"
                >
                  <option value="">Semua Bidang Pembelajaran</option>
                  {activeTracksForFilter.map((track) => (
                    <option key={track.id} value={track.id}>
                      {track.number}. {track.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </section>

        {/* Programs Grid */}
        <section className="py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {filteredPrograms.length === 0 && filteredFreeClasses.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-[#0B192E] p-10 text-center">
                <p className="font-display text-lg font-bold text-[#FFFFFF]">
                  Belum ada program yang sesuai dengan filter yang dipilih.
                </p>
                <p className="mt-2 text-sm text-[#94A3B8]">
                  Coba tampilkan semua program pelatihan atau periksa jadwal Kelas Gratis SAKITA.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setFormatFilter('all');
                      setSelectedTrackId('');
                    }}
                    className="inline-flex h-10 items-center justify-center rounded-lg bg-[#D4B77C] px-4 text-xs font-bold text-[#0B192E] hover:bg-[#E2C994]"
                  >
                    Tampilkan Semua Program
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/kelas-gratis')}
                    className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-700 px-4 text-xs font-semibold text-[#CBD5E1] hover:border-[#D4B77C] hover:text-white"
                  >
                    Lihat Kelas Gratis
                  </button>
                </div>
              </div>
            ) : (
              <>
              {filteredPrograms.length > 0 && (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredPrograms.map((prog) => {
                  const packages = getProgramPackages(prog);
                  const pricing = resolveProgramPackagePricings(packages, prog, serverNowMs);
                  const remaining = computeRemainingSeats(
                    prog.quota,
                    prog.confirmedCount,
                    prog.reservedCount,
                  );
                  const isDraft = prog.status === 'draft';
                  const isClosed = prog.status === 'closed' || prog.status === 'archived' || isDraft;
                  const isUpcoming = prog.status === 'upcoming';
                  const slug = encodeURIComponent(prog.slug || prog.id);
                  const hotelCoverSrc =
                    prog.hotelGallery?.[0]?.url?.trim() ||
                    (prog.id === DEFAULT_PROGRAM.id
                      ? settings.hotelGallery?.[0]?.url?.trim() || ''
                      : '');
                  const bannerSrc =
                    prog.bannerUrl?.trim() ||
                    (prog.id === DEFAULT_PROGRAM.id ? settings.bannerUrl : '');
                  const cityShort = (prog.city || '').split(',')[0].trim();

                  return (
                    <article
                      key={prog.id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0B192E] transition-colors hover:border-[#D4B77C]/45"
                    >
                      <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-slate-800 bg-[#061022]">
                        {bannerSrc ? (
                          <ResolvedAssetImage
                            src={bannerSrc}
                            alt={prog.name}
                            className="h-full w-full object-contain"
                          />
                        ) : hotelCoverSrc ? (
                          <ResolvedAssetImage
                            src={hotelCoverSrc}
                            alt={prog.location || prog.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center p-6 text-center">
                            <span className="font-display text-lg font-bold text-[#D4B77C]">
                              {prog.name}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
                          <span className="font-mono tracking-wider text-[#D4B77C] uppercase">
                            {getProgramTrackLabel(prog)}
                          </span>
                          <span className="text-[#94A3B8]">
                            {getProgramFormatLabel(prog.format)} · {getProgramStatusLabel(prog.status)}
                          </span>
                        </div>

                        <p className="mt-1.5 text-[11px] text-[#94A3B8]">
                          {getProgramTypeLabel(prog.programType)}
                        </p>

                        <h2 className="mt-2 font-display text-xl font-bold leading-snug text-[#FFFFFF]">
                          {prog.name}
                        </h2>

                        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
                          {prog.description}
                        </p>

                        <dl className="mt-5 space-y-2 border-t border-slate-800/90 pt-4 text-xs">
                          <div className="flex items-start gap-2.5 text-[#CBD5E1]">
                            <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4B77C]" />
                            <span>{prog.dateLabel}</span>
                          </div>
                          <div className="flex items-start gap-2.5 text-[#CBD5E1]">
                            <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4B77C]" />
                            <span>{prog.durationLabel}</span>
                          </div>
                          <div className="flex items-start gap-2.5 text-[#CBD5E1]">
                            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4B77C]" />
                            <span>{prog.location}</span>
                          </div>
                          <div className="flex items-start gap-2.5 text-[#CBD5E1]">
                            <Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4B77C]" />
                            <span>
                              Mentor: {getProgramMentors(prog)} · Kuota {prog.quota} peserta
                              {prog.status === 'open' && remaining > 0
                                ? ` (sisa ${remaining})`
                                : ''}
                            </span>
                          </div>
                        </dl>

                        <div className="mt-5 border-t border-slate-800/90 pt-4">
                          {pricing.hasAnyActivePromo ? (
                            <div>
                              <p className="font-mono text-[10px] font-semibold tracking-wider text-[#D4B77C] uppercase">
                                Early Bird s.d.{' '}
                                {pricing.promo.config.endDate
                                  ? formatIndoDateShort(pricing.promo.config.endDate)
                                  : 'batas promo'}
                              </p>
                              <div className="mt-1 flex items-baseline gap-2">
                                <span className="font-mono text-xl font-bold text-[#FFFFFF] tabular-nums">
                                  {formatRupiah(pricing.lowestEffectivePrice)}
                                </span>
                                <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                                  {formatRupiah(pricing.lowestNormalPrice)}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div>
                              <p className="text-[11px] text-[#94A3B8]">Biaya Pelatihan</p>
                              <p className="mt-0.5 font-mono text-xl font-bold text-[#FFFFFF] tabular-nums">
                                {formatRupiah(pricing.lowestEffectivePrice)}
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="mt-5 grid grid-cols-2 gap-2.5 pt-1">
                          <button
                            type="button"
                            onClick={() => navigate(`/pelatihan/${slug}`)}
                            className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-700 bg-[#081324] px-3 text-xs font-semibold text-[#F8FAFC] transition-colors hover:border-[#D4B77C] hover:text-[#D4B77C]"
                          >
                            {cityShort ? `Lihat ${cityShort}` : 'Lihat Detail'}
                          </button>
                          <button
                            type="button"
                            disabled={isClosed || isUpcoming}
                            onClick={() => navigate(`/pelatihan/${slug}/daftar`)}
                            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#D4B77C] px-3 text-xs font-bold text-[#0B192E] transition-colors hover:bg-[#E2C994] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <span>
                              {isDraft ? 'Draft' : isClosed ? 'Ditutup' : isUpcoming ? 'Segera' : 'Daftar'}
                            </span>
                            {!isClosed && !isUpcoming && <ArrowRight className="h-3.5 w-3.5" />}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
              )}

              {/* Dedicated Online Free Zoom Class Section (strictly separated from paid bootcamps) */}
              {filteredFreeClasses.length > 0 && (
                <div className={filteredPrograms.length > 0 ? 'mt-12 border-t border-slate-800 pt-10' : ''}>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-emerald-400">
                        PROGRAM ONLINE GRATIS · FREE ZOOM CLASS
                      </p>
                      <h2 className="mt-1 font-display text-2xl font-bold text-[#FFFFFF]">
                        Kelas Online Gratis SAKITA
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/kelas-gratis')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4B77C] hover:underline sm:text-sm"
                    >
                      <span>Buka Semua Kelas Gratis</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {filteredFreeClasses.map((fc) => {
                      const fcSlug = encodeURIComponent(fc.slug || fc.id);
                      const hasBonus = Boolean(fc.freeBonusTitle?.trim() || fc.freeBonusPoints?.length);
                      return (
                        <article
                          key={fc.id}
                          className="flex flex-col overflow-hidden rounded-2xl border border-emerald-500/30 bg-[#0B192E] transition-colors hover:border-[#D4B77C]/55"
                        >
                          {fc.bannerUrl?.trim() && (
                            <div className="border-b border-slate-800 bg-[#060C18] p-3">
                              <ResolvedAssetImage
                                src={fc.bannerUrl}
                                alt={fc.name}
                                className="mx-auto max-h-60 w-full rounded-lg object-contain"
                              />
                            </div>
                          )}
                          <div className="flex flex-1 flex-col p-6">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
                              <span className="inline-flex items-center gap-1 font-mono tracking-wider text-emerald-400 uppercase">
                                <Video className="h-3.5 w-3.5" />
                                <span>GRATIS · {fc.batchLabel || 'FREE ZOOM CLASS'}</span>
                              </span>
                              <span className="text-[#94A3B8]">
                                Online · {getProgramStatusLabel(fc.status)}
                              </span>
                            </div>

                            {fc.regionLabel?.trim() && (
                              <p className="mt-1.5 font-mono text-[11px] font-semibold tracking-wider text-[#D4B77C] uppercase">
                                {fc.regionLabel}
                              </p>
                            )}

                            <h3 className="mt-2 font-display text-xl font-bold leading-snug text-[#FFFFFF]">
                              {fc.name}
                            </h3>
                            {fc.theme?.trim() && (
                              <p className="mt-1 text-xs font-medium text-[#E2C994]">
                                &ldquo;{fc.theme}&rdquo;
                              </p>
                            )}

                            <dl className="mt-4 space-y-2 border-t border-slate-800/90 pt-4 text-xs text-[#CBD5E1]">
                              <div className="flex items-start gap-2.5">
                                <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4B77C]" />
                                <span>{fc.dateLabel}</span>
                              </div>
                              <div className="flex items-start gap-2.5">
                                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4B77C]" />
                                <span>
                                  {fc.freeTimeLabel || fc.durationLabel} · {fc.location}
                                </span>
                              </div>
                            </dl>

                            {hasBonus && (
                              <div className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#D4B77C]/30 bg-[#D4B77C]/10 px-3 py-1.5 text-[11px] font-semibold text-[#F5E3B8]">
                                <Gift className="h-3.5 w-3.5 shrink-0 text-[#D4B77C]" />
                                <span>Bonus E-book Gratis untuk Peserta</span>
                              </div>
                            )}

                            <div className="mt-5 border-t border-slate-800/90 pt-4">
                              <p className="text-[11px] text-emerald-300/80">Biaya Pendaftaran</p>
                              <p className="mt-0.5 font-mono text-xl font-bold text-emerald-300">
                                GRATIS (Rp0)
                              </p>
                            </div>

                            <div className="mt-5 pt-1">
                              <button
                                type="button"
                                onClick={() => navigate(`/kelas-gratis/${fcSlug}`)}
                                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[#D4B77C] px-4 text-xs font-bold text-[#0B192E] transition-colors hover:bg-[#E2C994]"
                              >
                                <span>Lihat Detail &amp; Daftar Gratis</span>
                                <ArrowRight className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}
              </>
            )}

            {/* Institutional & Free Class Guidance Banner */}
            <div className="mt-14 grid grid-cols-1 gap-4 rounded-2xl border border-slate-800 bg-[#0B192E] p-6 sm:grid-cols-2 sm:p-8">
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#D4B77C]">
                  Baru Mulai Belajar AI?
                </p>
                <h3 className="mt-2 font-display text-lg font-bold text-[#FFFFFF]">
                  Cek Jadwal Kelas Gratis SAKITA
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
                  Ikuti sesi pengenalan dan berbagi ilmu gratis sebelum melanjutkan ke kelas
                  intensif atau bootcamp.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/kelas-gratis')}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4B77C] hover:underline sm:text-sm"
                >
                  <span>Buka Halaman Kelas Gratis</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="border-t border-slate-800 pt-5 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-8">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#D4B77C]">
                  Corporate &amp; Institutional Training
                </p>
                <h3 className="mt-2 font-display text-lg font-bold text-[#FFFFFF]">
                  Butuh Pelatihan Khusus untuk Lembaga?
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
                  Kami menyelenggarakan pelatihan AI khusus untuk perusahaan, sekolah, pesantren,
                  UMKM, maupun instansi pemerintahan.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/kontak')}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4B77C] hover:underline sm:text-sm"
                >
                  <span>Konsultasi Kerja Sama</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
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
