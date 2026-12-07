import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Gift,
  MapPin,
  MessageCircle,
  Users,
  Video,
  X,
} from 'lucide-react';
import { ResolvedAssetImage } from '../components/ResolvedAssetImage';
import { SiteFooter } from '../components/layout/SiteFooter';
import { SiteHeader } from '../components/layout/SiteHeader';
import { useToast } from '../context/ToastContext';
import {
  DEFAULT_MERANGIN_FREE_CLASS,
  DEFAULT_TRAINERS,
  DEFAULT_WEBSITE_SETTINGS,
  getProgramStatusLabel,
  MERANGIN_FREE_CLASS_ID,
  MERANGIN_FREE_CLASS_SLUG,
} from '../lib/defaults';
import { toWhatsappLink } from '../lib/format';
import {
  DEFAULT_INSTITUTION_PROFILE,
  DEFAULT_LEARNING_TRACKS,
} from '../lib/institutionalDefaults';
import { trackMetaFreeClassWhatsappClick } from '../lib/metaPixel';
import {
  createFreeClassRegistration,
  fetchInstitutionProfile,
  fetchProgramBySlugOrId,
  fetchPublicLearningTracks,
  fetchPublicPrograms,
  fetchPublicTrainers,
  fetchWebsiteSettings,
  isDraftPreviewEnvironment,
  isSafeHttpUrl,
} from '../lib/sakitaService';
import { applyPageSeo, SEO_DEFAULTS } from '../lib/seo';
import type {
  InstitutionProfile,
  LearningTrack,
  Program,
  TrainerProfile,
  WebsiteSettings,
} from '../types';

interface FreeClassPageProps {
  navigate: (path: string) => void;
}

export function FreeClassPage({ navigate }: FreeClassPageProps) {
  const { toast } = useToast();
  const [settings, setSettings] = useState<WebsiteSettings>(DEFAULT_WEBSITE_SETTINGS);
  const [profile, setProfile] = useState<InstitutionProfile>(DEFAULT_INSTITUTION_PROFILE);
  const [freeClasses, setFreeClasses] = useState<Program[]>([DEFAULT_MERANGIN_FREE_CLASS]);
  const [tracks, setTracks] = useState<LearningTrack[]>(DEFAULT_LEARNING_TRACKS);
  const [trainers, setTrainers] = useState<TrainerProfile[]>(DEFAULT_TRAINERS);
  const [loading, setLoading] = useState(false);

  // Registration modal state (for 'form' and 'confirmation' modes)
  const [activeClass, setActiveClass] = useState<Program | null>(null);
  const [modalMode, setModalMode] = useState<'form' | 'confirmation' | 'submitted'>('form');
  const [submitting, setSubmitting] = useState(false);
  const [fullName, setFullName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [profession, setProfession] = useState('');
  const [city, setCity] = useState('');
  const [institution, setInstitution] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [webSettings, dbProfile, dbPrograms, dbTracks, dbTrainers] = await Promise.all([
          fetchWebsiteSettings().catch(() => DEFAULT_WEBSITE_SETTINGS),
          fetchInstitutionProfile().catch(() => DEFAULT_INSTITUTION_PROFILE),
          fetchPublicPrograms().catch(() => [DEFAULT_MERANGIN_FREE_CLASS] as Program[]),
          fetchPublicLearningTracks().catch(() => DEFAULT_LEARNING_TRACKS),
          fetchPublicTrainers().catch(() => DEFAULT_TRAINERS),
        ]);
        if (!active) return;
        setSettings(webSettings);
        setProfile(dbProfile);
        if (dbTracks.length > 0) setTracks(dbTracks);
        if (dbTrainers.length > 0) setTrainers(dbTrainers);

        let publishedFree = dbPrograms.filter(
          (p) =>
            p.status !== 'archived' &&
            (p.isFree === true || p.programType === 'free_zoom_class'),
        );

        // In AI Studio preview or ?preview=merangin, include Merangin draft for 1-click admin review
        if (isDraftPreviewEnvironment()) {
          const alreadyHasMerangin = publishedFree.some(
            (p) => p.id === MERANGIN_FREE_CLASS_ID || p.slug === MERANGIN_FREE_CLASS_SLUG,
          );
          if (!alreadyHasMerangin) {
            const meranginDraft = await fetchProgramBySlugOrId(MERANGIN_FREE_CLASS_ID).catch(
              () => DEFAULT_MERANGIN_FREE_CLASS,
            );
            if (meranginDraft && meranginDraft.status !== 'archived') {
              publishedFree = [...publishedFree, meranginDraft];
            }
          }
        }

        publishedFree.sort((a, b) => {
          if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
          return a.name.localeCompare(b.name);
        });
        setFreeClasses(publishedFree);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    applyPageSeo({
      title: SEO_DEFAULTS.freeClasses.title,
      description: SEO_DEFAULTS.freeClasses.description,
      path: '/kelas-gratis',
      imageUrl: profile.institutionalCoverUrl,
    });
  }, [profile.institutionalCoverUrl]);

  const trackById = useMemo(() => new Map(tracks.map((t) => [t.id, t])), [tracks]);
  const trainerById = useMemo(() => new Map(trainers.map((t) => [t.id, t])), [trainers]);

  const getMentorsLabel = (prog: Program): string => {
    if (prog.mentorIds && prog.mentorIds.length > 0) {
      const names = prog.mentorIds
        .map((id) => trainerById.get(id)?.fullName)
        .filter((n): n is string => Boolean(n));
      if (names.length > 0) return names.join(' & ');
    }
    return 'Tim Mentor SAKITA';
  };

  const resetForm = () => {
    setFullName('');
    setWhatsapp('');
    setEmail('');
    setProfession('');
    setCity('');
    setInstitution('');
  };

  const getDirectExternalHref = (prog: Program): string | null => {
    const mode = prog.freeRedirectMode || 'form';
    const redirectUrl = prog.freeRedirectUrl || '';
    const waGroupUrl = prog.whatsappGroupUrl || '';
    if (mode === 'whatsapp') {
      if (isSafeHttpUrl(redirectUrl)) return redirectUrl;
      if (isSafeHttpUrl(waGroupUrl)) return waGroupUrl;
      return toWhatsappLink(
        profile.contactWhatsapp || settings.whatsappNumber || '085121634560',
        `Assalamu'alaikum Admin SAKITA, saya ingin mendaftar Kelas Gratis: ${prog.name} (${prog.dateLabel}).`,
      );
    }
    if (mode === 'external' && isSafeHttpUrl(redirectUrl)) {
      return redirectUrl;
    }
    return null;
  };

  const handleOpenClassAction = (prog: Program) => {
    if (prog.status !== 'open' && prog.status !== 'draft') return;
    const mode = prog.freeRedirectMode || 'form';
    if (mode === 'confirmation') {
      setActiveClass(prog);
      setModalMode('confirmation');
      return;
    }
    resetForm();
    setActiveClass(prog);
    setModalMode('form');
  };

  const handleSubmitFreeRegistration = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeClass) return;
    if (!fullName.trim() || !whatsapp.trim() || !email.trim()) {
      toast('error', 'Lengkapi nama, WhatsApp, dan email terlebih dahulu.');
      return;
    }
    setSubmitting(true);
    try {
      await createFreeClassRegistration({
        programId: activeClass.id,
        programName: activeClass.name,
        fullName: fullName.trim(),
        whatsapp: whatsapp.trim(),
        email: email.trim(),
        profession: profession.trim() || 'Umum',
        city: city.trim() || 'Indonesia',
        institution: institution.trim(),
      });
      setModalMode('submitted');
      toast('success', 'Pendaftaran kelas gratis berhasil dicatat!');
    } catch (err) {
      console.error('Free registration failed:', err);
      toast(
        'error',
        'Gagal menyimpan pendaftaran.',
        'Pastikan seluruh kolom wajib terisi dengan benar lalu coba lagi.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const adminWaInfoLink = toWhatsappLink(
    profile.contactWhatsapp || settings.whatsappNumber || '085121634560',
    "Assalamu'alaikum Admin SAKITA, saya ingin mendapatkan informasi jadwal Kelas Gratis (Free Zoom Class) SAKITA berikutnya.",
  );

  return (
    <div className="min-h-screen bg-[#080F1D] text-[#F8FAFC]">
      <SiteHeader
        navigate={navigate}
        activeRoute="kelas-gratis"
        logoUrl={settings.logoUrl}
        brandName={settings.brandName || 'SAKITA'}
      />

      <main>
        {/* Header */}
        <section className="border-b border-slate-800/80 bg-[#0B192E] py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#D4B77C]">
              FREE ZOOM CLASS · KELAS GRATIS SAKITA
            </p>
            <h1 className="mt-2 max-w-3xl font-display text-3xl font-bold tracking-tight text-[#FFFFFF] sm:text-5xl [text-wrap:balance]">
              Belajar AI Bisa Dimulai dari Sini.
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
              Program kelas online gratis dari SEKOLAH AI KITA sebagai ruang berbagi ilmu,
              mengenal teknologi kecerdasan buatan secara benar, dan membantu siapa pun memulai
              perjalanan belajar AI tanpa biaya pendaftaran.
            </p>
          </div>
        </section>

        {/* Free Classes List or Honest Empty State */}
        <section className="py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            {loading ? (
              <div className="py-16 text-center text-sm text-[#94A3B8]">
                Memuat jadwal kelas gratis...
              </div>
            ) : freeClasses.length === 0 ? (
              <div className="mx-auto max-w-2xl rounded-2xl border border-slate-800 bg-[#0B192E] p-8 text-center sm:p-12">
                <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#D4B77C]/30 bg-[#D4B77C]/10 text-[#D4B77C]">
                  <Video className="h-6 w-6" />
                </div>
                <h2 className="mt-5 font-display text-xl font-bold text-[#FFFFFF] sm:text-2xl">
                  Belum ada kelas gratis yang dibuka saat ini.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
                  Jadwal Free Zoom Class SAKITA akan ditampilkan secara otomatis di halaman ini
                  segera setelah dibuka oleh tim pengelola. Sementara itu, kamu dapat melihat
                  program pelatihan aktif atau menghubungi admin untuk informasi jadwal berikutnya.
                </p>
                <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/pelatihan')}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#D4B77C] px-5 text-xs font-bold text-[#0B192E] transition-colors hover:bg-[#E2C994] sm:text-sm"
                  >
                    <span>Lihat Program Pelatihan</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <a
                    href={adminWaInfoLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-700 px-5 text-xs font-semibold text-[#F8FAFC] transition-colors hover:border-[#D4B77C] hover:text-[#D4B77C] sm:text-sm"
                  >
                    <MessageCircle className="h-4 w-4 text-emerald-400" />
                    <span>Tanya Jadwal via WhatsApp</span>
                  </a>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {freeClasses.map((prog) => {
                  const track = prog.learningTrackId
                    ? trackById.get(prog.learningTrackId)
                    : undefined;
                  const isDraft = prog.status === 'draft';
                  const isOpen = prog.status === 'open' || isDraft;
                  const directHref = isOpen ? getDirectExternalHref(prog) : null;
                  const detailPath = `/kelas-gratis/${encodeURIComponent(prog.slug || prog.id)}`;
                  const hasBonus = Boolean(
                    prog.freeBonusTitle?.trim() || (prog.freeBonusPoints && prog.freeBonusPoints.length > 0),
                  );

                  return (
                    <article
                      key={prog.id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0B192E] transition-colors hover:border-[#D4B77C]/45"
                    >
                      {prog.bannerUrl?.trim() && (
                        <div className="border-b border-slate-800 bg-[#060C18] p-3">
                          <ResolvedAssetImage
                            src={prog.bannerUrl}
                            alt={prog.name}
                            className="mx-auto max-h-72 w-full rounded-lg object-contain"
                          />
                        </div>
                      )}

                      <div className="flex flex-1 flex-col p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-bold tracking-wider text-emerald-400 uppercase">
                              GRATIS · {prog.batchLabel || 'FREE ZOOM CLASS'}
                            </span>
                            {isDraft && (
                              <span className="rounded border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                                DRAFT PREVIEW
                              </span>
                            )}
                          </div>
                          <span className="text-[#94A3B8]">
                            {getProgramStatusLabel(prog.status)}
                          </span>
                        </div>

                        {prog.regionLabel?.trim() ? (
                          <p className="mt-1.5 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-wider text-[#D4B77C] uppercase">
                            <MapPin className="h-3.5 w-3.5" />
                            <span>{prog.regionLabel}</span>
                          </p>
                        ) : track ? (
                          <p className="mt-1.5 font-mono text-[11px] font-semibold tracking-wider text-[#D4B77C] uppercase">
                            {track.name}
                          </p>
                        ) : null}

                        <h2 className="mt-2 font-display text-xl font-bold text-[#FFFFFF]">
                          {prog.name}
                        </h2>

                        {prog.theme?.trim() && (
                          <p className="mt-1 text-sm font-medium text-[#E2C994]">
                            &ldquo;{prog.theme}&rdquo;
                          </p>
                        )}

                        <p className="mt-2.5 text-sm leading-relaxed text-[#CBD5E1]">
                          {prog.description}
                        </p>

                        <dl className="mt-5 space-y-2 border-t border-slate-800 pt-4 text-xs text-[#CBD5E1]">
                          <div className="flex items-start gap-2.5">
                            <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4B77C]" />
                            <span>{prog.dateLabel}</span>
                          </div>
                          <div className="flex items-start gap-2.5">
                            <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4B77C]" />
                            <span>
                              {prog.freeTimeLabel || prog.durationLabel} · {prog.location}
                            </span>
                          </div>
                          <div className="flex items-start gap-2.5">
                            <Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4B77C]" />
                            <span>
                              Pemateri: {getMentorsLabel(prog)}
                              {prog.showQuota && prog.quota > 0
                                ? ` · Kuota ${prog.quota} peserta`
                                : ''}
                            </span>
                          </div>
                          {prog.freeTargetAudience?.trim() && (
                            <div className="text-[#94A3B8]">
                              Target peserta:{' '}
                              <span className="text-[#E2E8F0]">{prog.freeTargetAudience}</span>
                            </div>
                          )}
                        </dl>

                        {hasBonus && (
                          <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#D4B77C]/30 bg-[#D4B77C]/10 px-3 py-2 text-xs font-semibold text-[#F5E3B8]">
                            <Gift className="h-4 w-4 shrink-0 text-[#D4B77C]" />
                            <span>Bonus E-book Gratis untuk Peserta</span>
                          </div>
                        )}

                        <p className="mt-4 text-[11px] text-[#94A3B8]">
                          {prog.freeAccessNote?.trim() ||
                            'Tautan ruang Zoom dibagikan khusus kepada peserta melalui grup resmi.'}
                        </p>

                        <div className="mt-5 grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
                          <button
                            type="button"
                            onClick={() => navigate(detailPath)}
                            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#081324] px-4 text-sm font-semibold text-[#F8FAFC] transition-colors hover:border-[#D4B77C] hover:text-[#D4B77C]"
                          >
                            <span>Lihat Detail</span>
                            <ArrowRight className="h-4 w-4" />
                          </button>

                          {directHref ? (
                            <a
                              href={directHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() =>
                                trackMetaFreeClassWhatsappClick({
                                  programId: prog.id,
                                  programName: prog.name,
                                  source: 'free_class_catalog_card',
                                })
                              }
                              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#D4B77C] px-4 text-sm font-bold text-[#0B192E] transition-colors hover:bg-[#E2C994]"
                            >
                              <span>Daftar Gratis</span>
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          ) : (
                            <button
                              type="button"
                              disabled={!isOpen}
                              onClick={() => handleOpenClassAction(prog)}
                              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#D4B77C] px-4 text-sm font-bold text-[#0B192E] transition-colors hover:bg-[#E2C994] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <span>
                                {isOpen
                                  ? 'Daftar Gratis'
                                  : prog.status === 'upcoming'
                                    ? 'Segera Dibuka'
                                    : prog.status === 'completed'
                                      ? 'Kelas Selesai'
                                      : 'Pendaftaran Ditutup'}
                              </span>
                              {isOpen && <ArrowRight className="h-4 w-4" />}
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Lightweight Free Class Registration / Confirmation Modal (NO payment step) */}
      {activeClass && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Pendaftaran ${activeClass.name}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-700 bg-[#0B192E] p-6 text-[#F8FAFC] shadow-2xl">
            <button
              type="button"
              onClick={() => setActiveClass(null)}
              aria-label="Tutup"
              className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:border-[#D4B77C] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            {modalMode === 'form' && (
              <>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-400">
                  PENDAFTARAN KELAS GRATIS
                </p>
                <h3 className="mt-1 pr-8 font-display text-xl font-bold text-[#FFFFFF]">
                  {activeClass.name}
                </h3>
                <p className="mt-1 text-xs text-[#94A3B8]">
                  {activeClass.dateLabel} · {activeClass.freeTimeLabel || activeClass.durationLabel}
                </p>

                <form onSubmit={handleSubmitFreeRegistration} className="mt-5 space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#CBD5E1]">
                      Nama Lengkap <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Masukkan nama lengkap"
                      className="mt-1 h-10 w-full rounded-lg border border-slate-700 bg-[#081324] px-3 text-sm text-white focus:border-[#D4B77C] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[#CBD5E1]">
                        Nomor WhatsApp <span className="text-rose-400">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                        placeholder="08xxxxxxxxxx"
                        className="mt-1 h-10 w-full rounded-lg border border-slate-700 bg-[#081324] px-3 text-sm text-white focus:border-[#D4B77C] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#CBD5E1]">
                        Email <span className="text-rose-400">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nama@email.com"
                        className="mt-1 h-10 w-full rounded-lg border border-slate-700 bg-[#081324] px-3 text-sm text-white focus:border-[#D4B77C] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[#CBD5E1]">
                        Profesi / Kesibukan
                      </label>
                      <input
                        type="text"
                        value={profession}
                        onChange={(e) => setProfession(e.target.value)}
                        placeholder="Contoh: Guru, Pengusaha, Mahasiswa"
                        className="mt-1 h-10 w-full rounded-lg border border-slate-700 bg-[#081324] px-3 text-sm text-white focus:border-[#D4B77C] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#CBD5E1]">
                        Kota / Kabupaten
                      </label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Contoh: Merangin, Jambi"
                        className="mt-1 h-10 w-full rounded-lg border border-slate-700 bg-[#081324] px-3 text-sm text-white focus:border-[#D4B77C] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#CBD5E1]">
                      Instansi / Sekolah / Pesantren (Opsional)
                    </label>
                    <input
                      type="text"
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                      placeholder="Nama lembaga, sekolah, atau pesantren"
                      className="mt-1 h-10 w-full rounded-lg border border-slate-700 bg-[#081324] px-3 text-sm text-white focus:border-[#D4B77C] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#D4B77C] px-5 text-sm font-bold text-[#0B192E] transition-colors hover:bg-[#E2C994] disabled:opacity-50"
                  >
                    {submitting ? 'Menyimpan Pendaftaran...' : 'Konfirmasi Daftar Gratis'}
                  </button>
                </form>
              </>
            )}

            {(modalMode === 'submitted' || modalMode === 'confirmation') && (
              <div className="py-2 text-center">
                <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-[#FFFFFF]">
                  {modalMode === 'submitted'
                    ? 'Pendaftaran Kelas Gratis Berhasil'
                    : 'Informasi Akses Kelas Gratis'}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
                  {activeClass.freeAccessNote?.trim() ||
                    'Terima kasih telah mendaftar. Informasi jadwal dan akses ruang Zoom akan dikirimkan oleh tim SAKITA melalui grup atau kontak peserta resmi.'}
                </p>

                <div className="mt-6 flex flex-col gap-2.5">
                  {(isSafeHttpUrl(activeClass.whatsappGroupUrl || '') ||
                    isSafeHttpUrl(activeClass.freeRedirectUrl || '')) && (
                    <a
                      href={
                        isSafeHttpUrl(activeClass.whatsappGroupUrl || '')
                          ? activeClass.whatsappGroupUrl || ''
                          : activeClass.freeRedirectUrl || ''
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        trackMetaFreeClassWhatsappClick({
                          programId: activeClass.id,
                          programName: activeClass.name,
                          source: 'free_class_modal_wa',
                        })
                      }
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white hover:bg-emerald-500"
                    >
                      <span>Buka Grup / Tautan Peserta</span>
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveClass(null)}
                    className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-700 px-5 text-xs font-semibold text-[#CBD5E1] hover:border-[#D4B77C] hover:text-white"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <SiteFooter
        navigate={navigate}
        settings={settings}
        whatsappNumber={profile.contactWhatsapp || settings.whatsappNumber}
      />
    </div>
  );
}
