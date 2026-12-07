import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  ExternalLink,
  Gift,
  GraduationCap,
  Layers,
  MapPin,
  MessageCircle,
  Sparkles,
  Users,
  Video,
  X,
  ZoomIn,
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
} from '../lib/defaults';
import { toWhatsappLink } from '../lib/format';
import { DEFAULT_INSTITUTION_PROFILE } from '../lib/institutionalDefaults';
import { trackMetaFreeClassWhatsappClick } from '../lib/metaPixel';
import {
  createFreeClassRegistration,
  fetchInstitutionProfile,
  fetchProgramBySlugOrId,
  fetchPublicDemoApps,
  fetchPublicTrainers,
  fetchWebsiteSettings,
  isSafeHttpUrl,
} from '../lib/sakitaService';
import { applyPageSeo } from '../lib/seo';
import type {
  DemoAppItem,
  InstitutionProfile,
  Program,
  TrainerProfile,
  WebsiteSettings,
} from '../types';

interface FreeClassDetailPageProps {
  slug: string;
  navigate: (path: string) => void;
}

export function FreeClassDetailPage({ slug, navigate }: FreeClassDetailPageProps) {
  const { toast } = useToast();
  const [program, setProgram] = useState<Program | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<WebsiteSettings>(DEFAULT_WEBSITE_SETTINGS);
  const [profile, setProfile] = useState<InstitutionProfile>(DEFAULT_INSTITUTION_PROFILE);
  const [trainers, setTrainers] = useState<TrainerProfile[]>(DEFAULT_TRAINERS);
  const [demoApps, setDemoApps] = useState<DemoAppItem[]>([]);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; alt: string } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Lightweight registration modal (used if admin switches freeRedirectMode to 'form' or 'confirmation')
  const [modalMode, setModalMode] = useState<'closed' | 'form' | 'confirmation' | 'submitted'>('closed');
  const [submitting, setSubmitting] = useState(false);
  const [fullName, setFullName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [profession, setProfession] = useState('');
  const [city, setCity] = useState('');
  const [institution, setInstitution] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);

    async function load() {
      try {
        const [foundProg, webSettings, dbProfile, dbTrainers, dbDemos] = await Promise.all([
          fetchProgramBySlugOrId(slug).catch(() => null),
          fetchWebsiteSettings().catch(() => DEFAULT_WEBSITE_SETTINGS),
          fetchInstitutionProfile().catch(() => DEFAULT_INSTITUTION_PROFILE),
          fetchPublicTrainers().catch(() => DEFAULT_TRAINERS),
          fetchPublicDemoApps().catch(() => [] as DemoAppItem[]),
        ]);
        if (!active) return;

        setSettings(webSettings);
        setProfile(dbProfile);
        if (dbTrainers.length > 0) setTrainers(dbTrainers);
        setDemoApps(dbDemos);

        if (foundProg && (foundProg.isFree === true || foundProg.programType === 'free_zoom_class')) {
          setProgram(foundProg);
        } else {
          setProgram(null);
          setNotFound(true);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!program) return;
    applyPageSeo({
      title: program.seoTitle?.trim() || `${program.name} | SEKOLAH AI KITA`,
      description:
        program.seoDescription?.trim() ||
        program.description?.trim() ||
        DEFAULT_MERANGIN_FREE_CLASS.seoDescription ||
        '',
      path: `/kelas-gratis/${encodeURIComponent(program.slug || slug)}`,
      imageUrl: program.bannerUrl?.trim() || profile.institutionalCoverUrl,
    });
  }, [program, slug, profile.institutionalCoverUrl]);

  const assignedMentors = useMemo(() => {
    if (!program) return [];
    const byId = new Map(trainers.map((t) => [t.id, t]));
    if (program.mentorIds && program.mentorIds.length > 0) {
      const matched = program.mentorIds
        .map((id) => byId.get(id))
        .filter((t): t is TrainerProfile => Boolean(t));
      if (matched.length > 0) return matched;
    }
    const primary = trainers.find((t) => t.isPrimary) || trainers[0];
    return primary ? [primary] : [];
  }, [program, trainers]);

  const liveDemoApps = useMemo(
    () =>
      demoApps
        .filter((app) => app.isVisible && app.status === 'demo_tersedia' && isSafeHttpUrl(app.demoUrl))
        .sort((a, b) => a.orderNumber - b.orderNumber),
    [demoApps],
  );

  const isDraft = program?.status === 'draft';
  const isRegistrationOpen = program?.status === 'open' || isDraft;
  const isClosedStatus =
    program?.status === 'closed' ||
    program?.status === 'completed' ||
    program?.status === 'archived';
  const isUpcoming = program?.status === 'upcoming';

  const registrationMode = program?.freeRedirectMode || 'whatsapp';
  const whatsappGroupHref = useMemo(() => {
    if (!program) return '';
    if (isSafeHttpUrl(program.freeRedirectUrl || '')) return program.freeRedirectUrl!.trim();
    if (isSafeHttpUrl(program.whatsappGroupUrl || '')) return program.whatsappGroupUrl!.trim();
    return toWhatsappLink(
      program.contactWhatsapp || profile.contactWhatsapp || settings.whatsappNumber || '085121634560',
      program.whatsappMessage?.trim() ||
        `Assalamu'alaikum Admin SAKITA, saya ingin mendaftar ${program.name} (${program.dateLabel}).`,
    );
  }, [program, profile.contactWhatsapp, settings.whatsappNumber]);

  const adminConsultHref = useMemo(() => {
    const waNum =
      program?.contactWhatsapp || profile.contactWhatsapp || settings.whatsappNumber || '085121634560';
    const msg =
      program?.whatsappMessage?.trim() ||
      `Assalamu'alaikum Admin SAKITA, saya ingin bertanya tentang ${program?.name || 'Free Zoom Class SAKITA'}.`;
    return toWhatsappLink(waNum, msg);
  }, [program, profile.contactWhatsapp, settings.whatsappNumber]);

  const handleTrackWhatsappGroup = (source: string) => {
    if (!program) return;
    trackMetaFreeClassWhatsappClick({
      programId: program.id,
      programName: program.name,
      source,
    });
  };

  const handleOpenRegistrationModal = () => {
    if (!program || isClosedStatus || isUpcoming) return;
    if (registrationMode === 'confirmation') {
      setModalMode('confirmation');
      return;
    }
    setFullName('');
    setWhatsapp('');
    setEmail('');
    setProfession('');
    setCity(program.city || '');
    setInstitution('');
    setModalMode('form');
  };

  const handleSubmitFreeRegistration = async (e: FormEvent) => {
    e.preventDefault();
    if (!program) return;
    if (!fullName.trim() || !whatsapp.trim() || !email.trim()) {
      toast('error', 'Lengkapi nama lengkap, nomor WhatsApp, dan email terlebih dahulu.');
      return;
    }
    setSubmitting(true);
    try {
      await createFreeClassRegistration({
        programId: program.id,
        programName: program.name,
        fullName: fullName.trim(),
        whatsapp: whatsapp.trim(),
        email: email.trim(),
        profession: profession.trim() || 'Pendidik / Pengelola Lembaga',
        city: city.trim() || program.city || 'Indonesia',
        institution: institution.trim(),
      });
      setModalMode('submitted');
      toast('success', 'Pendaftaran Free Zoom Class berhasil dicatat!');
    } catch (err) {
      console.error('Free registration failed:', err);
      toast(
        'error',
        'Gagal menyimpan pendaftaran.',
        'Periksa kembali kolom wajib Anda lalu coba lagi.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyShareLink = async () => {
    if (!program) return;
    const shareUrl = `${window.location.origin}/kelas-gratis/${encodeURIComponent(program.slug || program.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      toast('success', 'Link halaman kelas gratis disalin', shareUrl);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      toast('info', 'Salin tautan secara manual', shareUrl);
    }
  };

  const renderPrimaryCta = (label: string, source: string, variant: 'gold' | 'emerald' = 'gold') => {
    const baseCls =
      variant === 'gold'
        ? 'inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#D4B77C] px-6 text-sm font-bold text-[#0B192E] transition-colors hover:bg-[#E2C994]'
        : 'inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-bold text-white transition-colors hover:bg-emerald-500';

    if (isClosedStatus || isUpcoming) {
      return (
        <button
          type="button"
          disabled
          className="inline-flex h-12 cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-6 text-sm font-bold text-slate-400"
        >
          <span>
            {program?.status === 'completed'
              ? 'Kelas Telah Selesai'
              : program?.status === 'upcoming'
                ? 'Segera Dibuka'
                : 'Pendaftaran Ditutup'}
          </span>
        </button>
      );
    }

    if (registrationMode === 'whatsapp' || registrationMode === 'external') {
      return (
        <a
          href={whatsappGroupHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => handleTrackWhatsappGroup(source)}
          className={baseCls}
        >
          <MessageCircle className="h-4 w-4" />
          <span>{label}</span>
          <ExternalLink className="h-3.5 w-3.5 opacity-80" />
        </a>
      );
    }

    return (
      <button type="button" onClick={handleOpenRegistrationModal} className={baseCls}>
        <span>{label}</span>
        <ArrowRight className="h-4 w-4" />
      </button>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080F1D] text-[#F8FAFC]">
        <SiteHeader
          navigate={navigate}
          activeRoute="kelas-gratis"
          logoUrl={settings.logoUrl}
          brandName={settings.brandName || 'SAKITA'}
        />
        <main className="flex min-h-[60vh] flex-col items-center justify-center px-4">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#D4B77C]/25 border-t-[#D4B77C]" />
          <p className="mt-3 text-xs text-[#94A3B8]">Memuat halaman Free Zoom Class SAKITA...</p>
        </main>
        <SiteFooter
          navigate={navigate}
          settings={settings}
          whatsappNumber={profile.contactWhatsapp || settings.whatsappNumber}
        />
      </div>
    );
  }

  if (notFound || !program) {
    return (
      <div className="min-h-screen bg-[#080F1D] text-[#F8FAFC]">
        <SiteHeader
          navigate={navigate}
          activeRoute="kelas-gratis"
          logoUrl={settings.logoUrl}
          brandName={settings.brandName || 'SAKITA'}
        />
        <main className="mx-auto max-w-2xl px-4 py-20 text-center">
          <div className="rounded-2xl border border-slate-800 bg-[#0B192E] p-8 sm:p-12">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#D4B77C]/30 bg-[#D4B77C]/10 text-[#D4B77C]">
              <Video className="h-6 w-6" />
            </div>
            <h1 className="mt-5 font-display text-2xl font-bold text-[#FFFFFF]">
              Halaman Kelas Gratis Tidak Tersedia
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
              Program Free Zoom Class yang Anda cari belum dipublikasikan atau telah diarsipkan.
              Silakan lihat daftar kelas gratis dan program pelatihan aktif SEKOLAH AI KITA.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/kelas-gratis')}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#D4B77C] px-5 text-xs font-bold text-[#0B192E] hover:bg-[#E2C994] sm:text-sm"
              >
                <span>Lihat Semua Kelas Gratis</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-700 px-5 text-xs font-semibold text-[#F8FAFC] hover:border-[#D4B77C] hover:text-[#D4B77C] sm:text-sm"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Kembali ke Beranda</span>
              </button>
            </div>
          </div>
        </main>
        <SiteFooter
          navigate={navigate}
          settings={settings}
          whatsappNumber={profile.contactWhatsapp || settings.whatsappNumber}
        />
      </div>
    );
  }

  const headlineLines = (program.headline?.trim() || program.theme?.trim() || program.name)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const narrativeParagraphs =
    program.freeMarketingNarrative && program.freeMarketingNarrative.length > 0
      ? program.freeMarketingNarrative
      : [];
  const curriculumItems = program.curriculum || [];
  const exampleApps = program.freeExampleApps || [];
  const bonusPoints = program.freeBonusPoints || [];
  const faqItems = program.freeFaqs || [];
  const hasBonusSection = Boolean(program.freeBonusTitle?.trim() || bonusPoints.length > 0);

  return (
    <div className="min-h-screen bg-[#080F1D] text-[#F8FAFC]">
      <SiteHeader
        navigate={navigate}
        activeRoute="kelas-gratis"
        logoUrl={settings.logoUrl}
        brandName={settings.brandName || 'SAKITA'}
      />

      {isDraft && (
        <div className="border-b border-amber-500/35 bg-amber-500/10 px-4 py-2.5 text-center text-xs text-amber-200">
          <span className="font-mono font-bold uppercase tracking-wider text-amber-300">
            DRAFT PREVIEW
          </span>
          <span className="mx-2 text-amber-400/70">·</span>
          <span>
            Halaman ini masih berstatus Draft untuk peninjauan administrator sebelum dipublikasikan
            ke publik.
          </span>
        </div>
      )}

      <main>
        {/* Top Breadcrumb */}
        <div className="border-b border-slate-800/70 bg-[#0B192E]/70">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => navigate('/kelas-gratis')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:text-[#D4B77C]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Kembali ke Daftar Kelas Gratis</span>
            </button>
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#081324] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[#D4B77C]/60 hover:text-[#D4B77C]"
            >
              {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedLink ? 'Tautan Disalin' : 'Salin Link Halaman'}</span>
            </button>
          </div>
        </div>

        {/* 1. HERO SECTION */}
        <section className="relative overflow-hidden border-b border-slate-800/80 bg-gradient-to-b from-[#0B192E] via-[#0B192E] to-[#080F1D] py-12 sm:py-16 lg:py-20">
          <div className="pointer-events-none absolute -top-28 right-0 h-80 w-80 rounded-full bg-[#D4B77C]/8 blur-3xl" />
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              {/* Hero Text Column */}
              <div className="lg:col-span-7">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400/35 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-300">
                    <Video className="h-3.5 w-3.5" />
                    <span>{program.batchLabel || 'FREE ZOOM CLASS'}</span>
                  </span>
                  {program.regionLabel?.trim() && (
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#D4B77C]/40 bg-[#D4B77C]/10 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#D4B77C]">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>{program.regionLabel}</span>
                    </span>
                  )}
                </div>

                <p className="mt-4 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#94A3B8]">
                  {program.name}
                </p>

                <h1 className="mt-2 font-display text-3xl font-bold leading-[1.15] tracking-tight text-[#FFFFFF] sm:text-4xl lg:text-[2.75rem] [text-wrap:balance]">
                  {headlineLines.map((line, idx) => (
                    <span key={idx} className="block">
                      {line}
                    </span>
                  ))}
                </h1>

                {program.subheadline?.trim() && (
                  <p className="mt-4 max-w-2xl text-base font-medium leading-relaxed text-[#E2C994] sm:text-lg">
                    {program.subheadline}
                  </p>
                )}

                {/* Event Schedule & Cost Key Grid (ZERO paid pricing / countdown / bank info) */}
                <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex items-start gap-3 rounded-xl border border-slate-800 bg-[#081324]/90 p-3.5">
                    <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#D4B77C]" />
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
                        Hari & Tanggal
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-[#FFFFFF]">
                        {program.dateLabel}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 rounded-xl border border-slate-800 bg-[#081324]/90 p-3.5">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#D4B77C]" />
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
                        Waktu Pelaksanaan
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-[#FFFFFF]">
                        {program.freeTimeLabel || program.durationLabel}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 rounded-xl border border-slate-800 bg-[#081324]/90 p-3.5">
                    <Video className="mt-0.5 h-4 w-4 shrink-0 text-[#D4B77C]" />
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
                        Media Pelaksanaan
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-[#FFFFFF]">
                        {program.location}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/8 p-3.5">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-emerald-300/80">
                        Biaya Pendaftaran
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-emerald-300">
                        GRATIS (Rp0)
                        {program.showQuota && program.quota > 0
                          ? ` · Kuota ${program.quota} peserta`
                          : ''}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Primary CTAs */}
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  {renderPrimaryCta('Daftar Gratis Sekarang', 'hero_primary_cta', 'gold')}
                  <a
                    href="#materi-zoom"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#081324]/70 px-5 text-sm font-semibold text-[#F8FAFC] transition-colors hover:border-[#D4B77C] hover:text-[#D4B77C]"
                  >
                    <span>Lihat Materi Kelas</span>
                  </a>
                </div>

                {/* Bonus E-book Highlight */}
                {hasBonusSection && (
                  <a
                    href="#bonus-ebook"
                    className="mt-5 inline-flex items-center gap-2.5 rounded-xl border border-[#D4B77C]/35 bg-[#D4B77C]/10 px-4 py-2.5 text-xs font-semibold text-[#F5E3B8] transition-colors hover:border-[#D4B77C]/70"
                  >
                    <Gift className="h-4 w-4 shrink-0 text-[#D4B77C]" />
                    <span>Bonus E-book Gratis untuk Peserta</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#D4B77C]" />
                  </a>
                )}
              </div>

              {/* Hero Flyer Column */}
              <div className="lg:col-span-5">
                {program.bannerUrl?.trim() ? (
                  <div className="overflow-hidden rounded-2xl border border-[#D4B77C]/30 bg-[#081324] p-2.5 shadow-2xl">
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxImage({
                          url: program.bannerUrl!.trim(),
                          alt: `Flyer Resmi ${program.name}`,
                        })
                      }
                      className="group relative block w-full overflow-hidden rounded-xl bg-[#060C18] text-left"
                    >
                      <ResolvedAssetImage
                        src={program.bannerUrl}
                        alt={`Flyer Resmi ${program.name}`}
                        className="mx-auto max-h-[520px] w-full object-contain"
                      />
                      <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#080F1D]/85 px-2.5 py-1.5 text-[11px] font-medium text-[#F8FAFC] backdrop-blur-sm transition-colors group-hover:border-[#D4B77C] group-hover:text-[#D4B77C]">
                        <ZoomIn className="h-3.5 w-3.5" />
                        <span>Perbesar Flyer</span>
                      </span>
                    </button>
                  </div>
                ) : (
                  <div className="relative overflow-hidden rounded-2xl border border-[#D4B77C]/35 bg-gradient-to-br from-[#0F2342] via-[#0B192E] to-[#07101F] p-6 shadow-2xl sm:p-8">
                    <div className="pointer-events-none absolute -right-12 -bottom-12 h-44 w-44 rounded-full bg-[#D4B77C]/12 blur-2xl" />
                    <div className="relative">
                      <div className="flex items-center justify-between gap-2 border-b border-slate-700/70 pb-4">
                        <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#D4B77C]">
                          SEKOLAH AI KITA
                        </span>
                        <span className="rounded bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                          GRATIS · Rp0
                        </span>
                      </div>

                      <p className="mt-5 font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#E2C994]">
                        {program.batchLabel || 'FREE ZOOM CLASS'}
                      </p>
                      <h2 className="mt-2 font-display text-2xl font-bold leading-snug text-[#FFFFFF]">
                        {program.theme || program.name}
                      </h2>
                      <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1]">
                        {program.subheadline}
                      </p>

                      <div className="mt-6 space-y-2.5 rounded-xl border border-slate-700/70 bg-[#081324]/85 p-4 text-xs text-[#E2E8F0]">
                        <div className="flex items-center gap-2.5">
                          <Calendar className="h-4 w-4 shrink-0 text-[#D4B77C]" />
                          <span className="font-semibold">{program.dateLabel}</span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <Clock className="h-4 w-4 shrink-0 text-[#D4B77C]" />
                          <span>Pukul {program.freeTimeLabel || program.durationLabel}</span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <Video className="h-4 w-4 shrink-0 text-[#D4B77C]" />
                          <span>{program.location}</span>
                        </div>
                        {program.regionLabel?.trim() && (
                          <div className="flex items-center gap-2.5">
                            <MapPin className="h-4 w-4 shrink-0 text-[#D4B77C]" />
                            <span>{program.regionLabel}</span>
                          </div>
                        )}
                      </div>

                      {hasBonusSection && (
                        <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-[#D4B77C]/30 bg-[#D4B77C]/10 px-3.5 py-2.5 text-xs font-semibold text-[#F5E3B8]">
                          <Gift className="h-4 w-4 shrink-0 text-[#D4B77C]" />
                          <span>Bonus E-book Gratis untuk Peserta</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 2. NARASI PEMASARAN */}
        {narrativeParagraphs.length > 0 && (
          <section className="border-b border-slate-800/80 py-14 sm:py-16">
            <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
              <div className="rounded-2xl border border-slate-800 bg-[#0B192E] p-7 sm:p-10">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#D4B77C]">
                  UNDANGAN TERBUKA · KEMANDIRIAN DIGITAL PENDIDIKAN
                </p>
                <div className="mt-5 space-y-4 text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
                  {narrativeParagraphs.map((para, idx) => {
                    const isFirstGreeting = idx === 0;
                    const isClosingMotto = idx === narrativeParagraphs.length - 1;
                    if (isFirstGreeting) {
                      return (
                        <p key={idx} className="font-semibold text-[#FFFFFF]">
                          {para}
                        </p>
                      );
                    }
                    if (isClosingMotto) {
                      return (
                        <p
                          key={idx}
                          className="border-l-2 border-[#D4B77C] pl-4 font-display text-base font-bold text-[#E2C994] sm:text-lg"
                        >
                          {para}
                        </p>
                      );
                    }
                    return <p key={idx}>{para}</p>;
                  })}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 3. TARGET PESERTA */}
        {(program.targetAudience?.length || program.freeTargetAudience?.trim()) && (
          <section className="border-b border-slate-800/80 bg-[#0B192E]/45 py-14 sm:py-16">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <div className="max-w-3xl">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#D4B77C]">
                  SIAPA YANG PERLU MENGIKUTI?
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold text-[#FFFFFF] sm:text-3xl">
                  Target Peserta Free Zoom Class
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
                  Program ini diselenggarakan khusus bagi ekosistem pendidikan di{' '}
                  <span className="font-semibold text-[#FFFFFF]">
                    {program.city || 'Kabupaten Merangin'}
                  </span>
                  . Tidak harus berlatar belakang IT dan dirancang ramah bagi pemula.
                </p>
              </div>

              {program.targetAudience && program.targetAudience.length > 0 ? (
                <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {program.targetAudience.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-800 bg-[#0B192E] p-5 transition-colors hover:border-[#D4B77C]/40"
                    >
                      <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D4B77C]/30 bg-[#D4B77C]/10 text-[#D4B77C]">
                        <GraduationCap className="h-4 w-4" />
                      </div>
                      <h3 className="mt-3.5 text-sm font-bold text-[#FFFFFF]">{item.role}</h3>
                      {item.desc?.trim() && (
                        <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">
                          {item.desc}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-6 rounded-xl border border-slate-800 bg-[#0B192E] p-5 text-sm text-[#CBD5E1]">
                  {program.freeTargetAudience}
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-[#CBD5E1]">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#081324] px-3 py-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Khusus sekolah dan pesantren di Kabupaten Merangin</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#081324] px-3 py-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Tidak harus berlatar belakang IT</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#081324] px-3 py-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Ramah bagi pemula</span>
                </span>
              </div>
            </div>
          </section>
        )}

        {/* 4. MATERI FREE ZOOM CLASS */}
        {curriculumItems.length > 0 && (
          <section id="materi-zoom" className="scroll-mt-20 border-b border-slate-800/80 py-14 sm:py-16">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <div className="max-w-3xl">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#D4B77C]">
                  MATERI FREE ZOOM CLASS
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold text-[#FFFFFF] sm:text-3xl">
                  Apa yang Akan Dipelajari?
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
                  Seluruh materi disajikan secara ringkas, praktis, dan mudah dipahami oleh kalangan
                  pendidik maupun pengelola sekolah dan pesantren.
                </p>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {curriculumItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col rounded-xl border border-slate-800 bg-[#0B192E] p-5 transition-colors hover:border-[#D4B77C]/45"
                  >
                    <span className="font-mono text-xs font-bold text-[#D4B77C]">
                      {item.number || String(idx + 1).padStart(2, '0')}
                    </span>
                    <h3 className="mt-2 text-base font-bold text-[#FFFFFF]">{item.title}</h3>
                    {item.description?.trim() && (
                      <p className="mt-2 flex-1 text-xs leading-relaxed text-[#CBD5E1]">
                        {item.description}
                      </p>
                    )}
                    {item.benefit?.trim() && (
                      <p className="mt-3 border-t border-slate-800 pt-2.5 text-[11px] font-medium text-[#E2C994]">
                        {item.benefit}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {program.freeSyllabusNote?.trim() && (
                <div className="mt-6 flex items-start gap-3 rounded-xl border border-[#D4B77C]/30 bg-[#D4B77C]/8 p-4 text-xs leading-relaxed text-[#F1E2BF] sm:text-sm">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D4B77C]" />
                  <p>{program.freeSyllabusNote}</p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 5. CONTOH APLIKASI PENDIDIKAN */}
        {exampleApps.length > 0 && (
          <section className="border-b border-slate-800/80 bg-[#0B192E]/45 py-14 sm:py-16">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <div className="max-w-3xl">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#D4B77C]">
                  INSPIRASI SOLUSI DIGITAL LEMBAGA
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold text-[#FFFFFF] sm:text-3xl [text-wrap:balance]">
                  Bayangkan Jika Sekolah dan Pesantren Anda Bisa Membuat Aplikasi Sendiri.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
                  Berikut ragam contoh aplikasi pendidikan dan kepesantrenan yang dapat dikembangkan
                  dengan bantuan teknologi AI sesuai kebutuhan masing-masing lembaga:
                </p>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {exampleApps.map((appName, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-[#0B192E] p-4"
                  >
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#D4B77C]/15 font-mono text-[10px] font-bold text-[#D4B77C]">
                      {idx + 1}
                    </span>
                    <span className="text-xs font-semibold leading-snug text-[#F8FAFC]">
                      {appName}
                    </span>
                  </div>
                ))}
              </div>

              <p className="mt-5 text-xs leading-relaxed text-[#94A3B8]">
                * Contoh di atas merupakan gambaran ragam aplikasi pendidikan yang dapat dibangun
                menggunakan pendekatan AI. Tidak seluruh aplikasi diselesaikan dalam satu sesi Free
                Zoom Class, melainkan diperkenalkan alur dan contoh nyatanya agar peserta memahami
                potensinya.
              </p>

              {/* Link to existing real SAKITA Demo Apps (no fabricated demos) */}
              {liveDemoApps.length > 0 && (
                <div className="mt-7 rounded-2xl border border-slate-800 bg-[#0B192E] p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D4B77C]">
                        DEMO APLIKASI NYATA SAKITA
                      </p>
                      <p className="mt-1 text-xs text-[#CBD5E1]">
                        Lihat contoh karya aplikasi nyata yang telah dikembangkan di ekosistem
                        SEKOLAH AI KITA.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/galeri')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4B77C] hover:text-[#E2C994]"
                    >
                      <span>Buka Galeri Karya</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    {liveDemoApps.slice(0, 6).map((demo) => (
                      <a
                        key={demo.id}
                        href={demo.demoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#081324] px-3.5 py-2 text-xs font-medium text-[#E2E8F0] transition-colors hover:border-[#D4B77C] hover:text-[#D4B77C]"
                      >
                        <Layers className="h-3.5 w-3.5 text-[#D4B77C]" />
                        <span>{demo.name}</span>
                        <ExternalLink className="h-3 w-3 opacity-70" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 6. BONUS E-BOOK GRATIS */}
        {hasBonusSection && (
          <section id="bonus-ebook" className="scroll-mt-20 border-b border-slate-800/80 py-14 sm:py-16">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <div className="overflow-hidden rounded-2xl border border-[#D4B77C]/40 bg-gradient-to-br from-[#0F2240] via-[#0B192E] to-[#081120] p-6 sm:p-10">
                <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                  {/* E-book Cover */}
                  <div className="lg:col-span-4">
                    {program.freeBonusCoverUrl?.trim() ? (
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxImage({
                            url: program.freeBonusCoverUrl!.trim(),
                            alt: `Cover E-book ${program.freeBonusTitle || 'SAKITA'}`,
                          })
                        }
                        className="group relative mx-auto block max-w-[280px] overflow-hidden rounded-xl border border-[#D4B77C]/40 bg-[#060D1A] p-2 shadow-2xl"
                      >
                        <ResolvedAssetImage
                          src={program.freeBonusCoverUrl}
                          alt={`Cover E-book ${program.freeBonusTitle || 'SAKITA'}`}
                          className="h-auto w-full rounded-lg object-contain"
                        />
                        <span className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-md bg-[#080F1D]/85 px-2 py-1 text-[10px] font-medium text-[#F8FAFC]">
                          <ZoomIn className="h-3 w-3" />
                          <span>Lihat Cover</span>
                        </span>
                      </button>
                    ) : (
                      <div className="mx-auto flex aspect-[3/4] max-w-[270px] flex-col justify-between rounded-xl border border-[#D4B77C]/45 bg-gradient-to-b from-[#13294B] via-[#0B192E] to-[#07101F] p-6 shadow-2xl">
                        <div>
                          <span className="inline-block rounded border border-[#D4B77C]/40 bg-[#D4B77C]/15 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#D4B77C]">
                            E-BOOK PANDUAN PRAKTIS
                          </span>
                          <h3 className="mt-5 font-display text-xl font-bold leading-snug text-[#FFFFFF]">
                            {program.freeBonusTitle || 'BIKIN APLIKASI DALAM HITUNGAN MENIT'}
                          </h3>
                          {program.freeBonusSubtitle?.trim() && (
                            <p className="mt-2 text-xs text-[#E2C994]">
                              {program.freeBonusSubtitle}
                            </p>
                          )}
                        </div>
                        <div className="border-t border-slate-700/70 pt-4">
                          <div className="flex items-center gap-2 text-[#D4B77C]">
                            <BookOpen className="h-4 w-4 shrink-0" />
                            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider">
                              SEKOLAH AI KITA (SAKITA)
                            </span>
                          </div>
                          {program.freeBonusAuthor?.trim() && (
                            <p className="mt-2 text-[11px] leading-snug text-[#CBD5E1]">
                              {program.freeBonusAuthor}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* E-book Details */}
                  <div className="lg:col-span-8">
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#D4B77C]/40 bg-[#D4B77C]/15 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#D4B77C]">
                      <Gift className="h-3.5 w-3.5" />
                      <span>BONUS EKSKLUSIF PESERTA</span>
                    </span>

                    <h2 className="mt-4 font-display text-2xl font-bold text-[#FFFFFF] sm:text-3xl">
                      {program.freeBonusTitle || 'BIKIN APLIKASI DALAM HITUNGAN MENIT'}
                    </h2>

                    {program.freeBonusSubtitle?.trim() && (
                      <p className="mt-1.5 text-sm font-medium text-[#E2C994] sm:text-base">
                        {program.freeBonusSubtitle}
                      </p>
                    )}

                    {bonusPoints.length > 0 && (
                      <div className="mt-6">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                          Isi Pembahasan E-book:
                        </p>
                        <ul className="mt-3 space-y-2.5">
                          {bonusPoints.map((point, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-2.5 text-sm text-[#E2E8F0]"
                            >
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D4B77C]" />
                              <span>{point}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {program.freeBonusAuthor?.trim() && (
                      <div className="mt-6 rounded-xl border border-slate-700/80 bg-[#081324]/80 px-4 py-3 text-xs text-[#CBD5E1]">
                        <span className="text-[#94A3B8]">Penulis: </span>
                        <span className="font-semibold text-[#FFFFFF]">
                          {program.freeBonusAuthor}
                        </span>
                      </div>
                    )}

                    {/* Strictly NO public download link — participants obtain it by registering & attending */}
                    <p className="mt-4 text-xs font-medium text-[#E2C994] sm:text-sm">
                      {program.freeBonusNote?.trim() ||
                        'Daftar dan ikuti Free Zoom Class untuk mendapatkan bonus e-book gratis.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 7. INFORMASI PEMATERI (Reuses existing Founder / Mentor from DB, no duplication) */}
        {assignedMentors.length > 0 && (
          <section className="border-b border-slate-800/80 bg-[#0B192E]/45 py-14 sm:py-16">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <div className="max-w-3xl">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#D4B77C]">
                  PEMATERI FREE ZOOM CLASS
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold text-[#FFFFFF] sm:text-3xl">
                  Belajar Langsung Bersama Praktisi AI & Pendidikan
                </h2>
              </div>

              <div className="mt-8 space-y-6">
                {assignedMentors.map((mentor) => {
                  const bioParagraphs = (mentor.bio || '')
                    .split(/\n+/)
                    .map((p) => p.trim())
                    .filter(Boolean);
                  return (
                    <div
                      key={mentor.id}
                      className="grid grid-cols-1 items-center gap-7 rounded-2xl border border-slate-800 bg-[#0B192E] p-6 sm:p-8 lg:grid-cols-12"
                    >
                      <div className="lg:col-span-4">
                        <div className="mx-auto max-w-[260px] overflow-hidden rounded-2xl border border-[#D4B77C]/35 bg-[#081324]">
                          {mentor.photoUrl?.trim() ? (
                            <ResolvedAssetImage
                              src={mentor.photoUrl}
                              alt={mentor.fullName}
                              className="aspect-[4/5] w-full object-cover object-top"
                            />
                          ) : (
                            <div className="flex aspect-[4/5] items-center justify-center bg-[#081324] font-display text-4xl font-bold text-[#D4B77C]">
                              {mentor.fullName.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="lg:col-span-8">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#D4B77C]">
                          <Award className="h-3.5 w-3.5" />
                          <span>{mentor.roleBadge || mentor.titlePrimary}</span>
                        </span>
                        <h3 className="mt-2 font-display text-2xl font-bold text-[#FFFFFF]">
                          {mentor.fullName}
                        </h3>
                        <p className="mt-1 text-sm font-medium text-[#E2C994]">
                          {mentor.titleSecondary || mentor.titlePrimary}
                        </p>

                        <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#CBD5E1]">
                          {bioParagraphs.slice(0, 3).map((para, idx) => (
                            <p key={idx}>{para}</p>
                          ))}
                        </div>

                        {mentor.background && mentor.background.length > 0 && (
                          <div className="mt-5 flex flex-wrap gap-2">
                            {mentor.background.slice(0, 5).map((bg, idx) => (
                              <span
                                key={idx}
                                className="rounded-lg border border-slate-700/80 bg-[#081324] px-3 py-1 text-[11px] text-[#CBD5E1]"
                              >
                                {bg}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* 8. PENDAFTARAN GRATIS & GRUP WHATSAPP */}
        <section id="daftar-gratis" className="scroll-mt-20 border-b border-slate-800/80 py-14 sm:py-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-[#D4B77C]/40 bg-gradient-to-b from-[#0F2342] to-[#0B192E] p-7 text-center sm:p-10">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">
                PENDAFTARAN GRATIS · TANPA BIAYA (Rp0)
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold text-[#FFFFFF] sm:text-3xl [text-wrap:balance]">
                Siap Mengikuti Free Zoom Class?
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#CBD5E1]">
                {program.freeAccessNote?.trim() ||
                  'Silakan bergabung ke grup WhatsApp resmi peserta. Link Zoom Meeting dan informasi pelaksanaan akan dibagikan melalui grup tersebut.'}
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-xs text-[#E2E8F0]">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-[#D4B77C]" />
                  <span>{program.dateLabel}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-[#D4B77C]" />
                  <span>{program.freeTimeLabel || program.durationLabel}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Video className="h-4 w-4 text-[#D4B77C]" />
                  <span>{program.location}</span>
                </span>
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                {renderPrimaryCta('Daftar Gratis Sekarang', 'bottom_primary_cta', 'gold')}
                {isRegistrationOpen && registrationMode === 'whatsapp' && (
                  <a
                    href={whatsappGroupHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => handleTrackWhatsappGroup('bottom_group_cta')}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-bold text-white transition-colors hover:bg-emerald-500"
                  >
                    <Users className="h-4 w-4" />
                    <span>Gabung Grup WhatsApp</span>
                    <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                  </a>
                )}
              </div>

              <p className="mt-5 text-[11px] text-[#94A3B8]">
                Butuh bantuan pendaftaran untuk sekolah atau pesantren Anda?{' '}
                <a
                  href={adminConsultHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#D4B77C] underline-offset-2 hover:underline"
                >
                  Hubungi Admin SAKITA via WhatsApp
                </a>
              </p>
            </div>
          </div>
        </section>

        {/* 9. FAQ FREE ZOOM CLASS */}
        {faqItems.length > 0 && (
          <section className="py-14 sm:py-16">
            <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
              <div className="text-center">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#D4B77C]">
                  PERTANYAAN UMUM
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold text-[#FFFFFF] sm:text-3xl">
                  FAQ Free Zoom Class
                </h2>
              </div>

              <div className="mt-8 space-y-3">
                {faqItems.map((faq, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div
                      key={idx}
                      className="overflow-hidden rounded-xl border border-slate-800 bg-[#0B192E]"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[#FFFFFF] transition-colors hover:text-[#D4B77C]"
                      >
                        <span>{faq.question}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[#D4B77C] transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="border-t border-slate-800/80 px-5 py-4 text-sm leading-relaxed text-[#CBD5E1]">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-8 text-center">
                <span className="inline-flex items-center gap-2 text-xs text-[#94A3B8]">
                  Status kelas:{' '}
                  <strong className="text-[#E2E8F0]">
                    {getProgramStatusLabel(program.status)}
                  </strong>
                </span>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Lightweight Internal Registration Modal (if admin chooses 'form' or 'confirmation' mode) */}
      {modalMode !== 'closed' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Pendaftaran ${program.name}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-700 bg-[#0B192E] p-6 text-[#F8FAFC] shadow-2xl">
            <button
              type="button"
              onClick={() => setModalMode('closed')}
              aria-label="Tutup"
              className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:border-[#D4B77C] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            {modalMode === 'form' && (
              <>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-400">
                  PENDAFTARAN GRATIS (Rp0)
                </p>
                <h3 className="mt-1 pr-8 font-display text-xl font-bold text-[#FFFFFF]">
                  {program.name}
                </h3>
                <p className="mt-1 text-xs text-[#94A3B8]">
                  {program.dateLabel} · {program.freeTimeLabel || program.durationLabel}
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
                        Jabatan / Profesi
                      </label>
                      <input
                        type="text"
                        value={profession}
                        onChange={(e) => setProfession(e.target.value)}
                        placeholder="Guru, Ustadz, Kepala Sekolah"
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
                        placeholder="Kabupaten Merangin"
                        className="mt-1 h-10 w-full rounded-lg border border-slate-700 bg-[#081324] px-3 text-sm text-white focus:border-[#D4B77C] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#CBD5E1]">
                      Nama Sekolah / Pesantren / Yayasan
                    </label>
                    <input
                      type="text"
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                      placeholder="Nama sekolah atau pesantren Anda"
                      className="mt-1 h-10 w-full rounded-lg border border-slate-700 bg-[#081324] px-3 text-sm text-white focus:border-[#D4B77C] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#D4B77C] px-5 text-sm font-bold text-[#0B192E] hover:bg-[#E2C994] disabled:opacity-50"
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
                    : 'Informasi Grup Peserta'}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
                  {program.freeAccessNote?.trim() ||
                    'Silakan bergabung ke grup WhatsApp resmi peserta. Link Zoom Meeting dan informasi pelaksanaan akan dibagikan melalui grup tersebut.'}
                </p>
                <div className="mt-6 flex flex-col gap-2.5">
                  {isSafeHttpUrl(whatsappGroupHref) && (
                    <a
                      href={whatsappGroupHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => handleTrackWhatsappGroup('modal_post_submit_wa')}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white hover:bg-emerald-500"
                    >
                      <span>Gabung Grup WhatsApp Peserta</span>
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setModalMode('closed')}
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

      {/* Lightbox for Flyer / E-book Cover */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxImage.alt}
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92vh] max-w-4xl overflow-hidden rounded-2xl border border-slate-700 bg-[#080F1D] p-2"
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              aria-label="Tutup pratinjau"
              className="absolute top-3 right-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#080F1D]/85 text-white hover:text-[#D4B77C]"
            >
              <X className="h-5 w-5" />
            </button>
            <ResolvedAssetImage
              src={lightboxImage.url}
              alt={lightboxImage.alt}
              className="max-h-[86vh] w-auto rounded-xl object-contain"
            />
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
