import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Copy,
  ExternalLink,
  FileCheck2,
  Gift,
  GraduationCap,
  ImageIcon,
  Info,
  Landmark,
  Layers,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Store,
  Target,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { ResolvedAssetImage } from '../components/ResolvedAssetImage';
import { SiteHeader } from '../components/layout/SiteHeader';
import { CountdownTimer } from '../components/landing/CountdownTimer';
import { DemoAppGallerySection } from '../components/landing/DemoAppGallerySection';
import { LegalModal } from '../components/landing/LegalModal';
import { TrainerProfileSection } from '../components/landing/TrainerProfileSection';
import { useToast } from '../context/ToastContext';
import {
  DAILY_SESSION_TIMETABLE,
  DEFAULT_DEMO_APPS,
  DEFAULT_MERANGIN_FREE_CLASS,
  DEFAULT_PALEMBANG_PROGRAM,
  DEFAULT_PROGRAM,
  DEFAULT_TRAINERS,
  DEFAULT_WEBSITE_SETTINGS,
  FRIDAY_SESSION_TIMETABLE,
  getProgramFormatLabel,
  getProgramPackages,
  getProgramStatusLabel,
  INITIAL_FACILITIES,
  INITIAL_JAMBI_DAY_SCHEDULES,
  MERANGIN_FREE_CLASS_ID,
  MERANGIN_FREE_CLASS_SLUG,
  OFFICIAL_JAMBI_WA_MESSAGE,
} from '../lib/defaults';
import { computeRemainingSeats, formatRupiah, toWhatsappLink } from '../lib/format';
import { DEFAULT_INSTITUTION_PROFILE } from '../lib/institutionalDefaults';
import {
  trackMetaContact,
  trackMetaViewContent,
  trackMetaViewDemoApp,
} from '../lib/metaPixel';
import {
  fetchInstitutionProfile,
  fetchProgramBySlugOrId,
  fetchPublicDemoApps,
  fetchPublicPrograms,
  fetchPublicTrainers,
  fetchWebsiteSettings,
  isDraftPreviewEnvironment,
  isSafeHttpUrl,
} from '../lib/sakitaService';
import {
  formatIndoDateShort,
  getTimezoneShortLabel,
  PALEMBANG_PROGRAM_ID,
  PALEMBANG_PROGRAM_SLUG,
  resolveProgramPackagePricings,
} from '../lib/pricing';
import { applyPageSeo, SEO_DEFAULTS } from '../lib/seo';
import { useServerClock } from '../lib/serverClock';
import type {
  DemoAppItem,
  InstitutionProfile,
  Program,
  TrainerProfile,
  TrainingPackageCode,
  WebsiteSettings,
} from '../types';

interface LandingPageProps {
  navigate: (path: string) => void;
  initialProgramSlug?: string;
  isDedicatedEventRoute?: boolean;
  initialSection?: 'pelatihan';
}

const V4_PROBLEMS = [
  'Ingin membuat aplikasi untuk usaha atau organisasi, tetapi biaya jasa pembuatan aplikasi terlalu mahal.',
  'Punya banyak ide aplikasi, website, dan produk digital yang selalu tertunda karena tidak bisa coding.',
  'Pekerjaan administrasi, pencatatan, dan laporan harian masih manual sehingga menyita banyak waktu.',
  'Ingin memiliki website profil atau landing page profesional, namun selalu bergantung pada vendor eksternal.',
  'Merasa tertinggal oleh perkembangan AI dan bingung mulai belajar praktik dari mana.',
  'Ingin memiliki keterampilan digital yang relevan untuk pekerjaan maupun membuka peluang jasa baru.',
  'Khawatir AI terlalu teknis atau sulit dipelajari karena tidak berlatar belakang IT.',
];

const V4_TARGET_AUDIENCE = [
  {
    code: 'A',
    role: 'Pengusaha & UMKM',
    icon: Store,
    desc: 'Membangun aplikasi kasir, katalog produk, landing page penjualan, pencatatan transaksi, hingga dashboard usaha sendiri.',
  },
  {
    code: 'B',
    role: 'Pendidikan & Pesantren',
    icon: GraduationCap,
    desc: 'Guru, kepala sekolah, operator, dan pengelola pesantren yang ingin membangun PPDB, SPP, akademik, absensi, dan sistem santri.',
  },
  {
    code: 'C',
    role: 'Pemerintahan & Perkantoran',
    icon: Landmark,
    desc: 'ASN, perangkat desa, staf administrasi, dan manajer untuk surat-menyurat, arsip dokumen, serta dashboard monitoring.',
  },
  {
    code: 'D',
    role: 'Freelancer & Content Creator',
    icon: Sparkles,
    desc: 'Membangun website portofolio, landing page klien, tool produktivitas, dan membuka peluang jasa pembuatan produk digital.',
  },
  {
    code: 'E',
    role: 'Mahasiswa & Pelajar',
    icon: Layers,
    desc: 'Menyiapkan portofolio proyek digital nyata, aplikasi tugas akhir, serta keterampilan praktis yang dicari di dunia kerja.',
  },
  {
    code: 'F',
    role: 'Masyarakat Umum',
    icon: Users,
    desc: 'Siapa pun yang ingin naik kelas dari sekadar pengguna teknologi menjadi pencipta solusi digital, ramah untuk pemula.',
  },
];

const V4_BENEFIT_PILLARS = [
  {
    label: '01 · Kemandirian & Produktivitas',
    accent: 'cyan' as const,
    items: [
      'Memahami alur kerja menciptakan aplikasi, website, dan landing page menggunakan AI dari nol.',
      'Mampu merancang aplikasi pribadi untuk mendukung pekerjaan, catatan, maupun produktivitas harian.',
      'Mengurangi ketergantungan penuh pada vendor untuk kebutuhan sistem dasar dan halaman web.',
      'Meningkatkan efisiensi administrasi dan digitalisasi data secara terstruktur.',
    ],
  },
  {
    label: '02 · Solusi Usaha, Lembaga & Instansi',
    accent: 'gold' as const,
    items: [
      'Membangun landing page dan website profesional untuk usaha, UMKM, sekolah, maupun personal brand.',
      'Menerapkan konsep aplikasi kasir, pencatatan usaha, serta manajemen sekolah dan pesantren.',
      'Merancang dashboard monitoring dan aplikasi pelayanan publik atau perkantoran sesuai kebutuhan.',
      'Mengembangkan ulang dan menyesuaikan fitur proyek secara mandiri setelah pelatihan selesai.',
    ],
  },
  {
    label: '03 · Karya, Publikasi & Peluang Baru',
    accent: 'emerald' as const,
    items: [
      'Memahami cara mempublikasikan website dan aplikasi agar dapat diakses secara online.',
      'Memiliki 10 target proyek praktik lintas sektor sebagai fondasi portofolio digital.',
      'Memahami dasar penyusunan penawaran jasa pembuatan website dan aplikasi untuk klien.',
      'Mendapatkan wawasan pengembangan produk digital sebagai peluang penghasilan baru.',
      'Terhubung dengan Komunitas SAKITA untuk diskusi, pembaruan ilmu, dan kolaborasi lanjutan.',
    ],
  },
];

const V4_PRODUCT_TYPES = [
  'Aplikasi Pribadi',
  'Aplikasi Bisnis & UMKM',
  'Aplikasi Sekolah & Pesantren',
  'Aplikasi Pemerintahan',
  'Aplikasi Perkantoran',
  'Website Profesional',
  'Landing Page Marketing',
  'Dashboard Monitoring',
];

const HOME_PRINCIPLE_ICONS = [BookOpen, Target, Compass] as const;

interface DayScheduleView {
  dayLabel: string;
  dateNote: string;
  focusTitle: string;
  summary: string;
  highlights: string[];
}

export function LandingPage({
  navigate,
  initialProgramSlug,
  isDedicatedEventRoute = false,
  initialSection,
}: LandingPageProps) {
  const { toast } = useToast();
  const [settings, setSettings] = useState<WebsiteSettings>(DEFAULT_WEBSITE_SETTINGS);
  const [institutionProfile, setInstitutionProfile] = useState<InstitutionProfile>(
    DEFAULT_INSTITUTION_PROFILE,
  );
  const [programs, setPrograms] = useState<Program[]>([DEFAULT_PROGRAM, DEFAULT_PALEMBANG_PROGRAM]);
  const [freeClasses, setFreeClasses] = useState<Program[]>([DEFAULT_MERANGIN_FREE_CLASS]);
  const [trainers, setTrainers] = useState<TrainerProfile[]>(DEFAULT_TRAINERS);
  const [demoApps, setDemoApps] = useState<DemoAppItem[]>(DEFAULT_DEMO_APPS);
  const [selectedProgramId, setSelectedProgramId] = useState<string>(DEFAULT_PROGRAM.id);
  const [eventFilter, setEventFilter] = useState<'all' | 'open' | 'upcoming' | 'offline' | 'online'>('all');

  // Interactive UI States
  const [activeDayTab, setActiveDayTab] = useState(0);
  const [activeHotelIdx, setActiveHotelIdx] = useState(0);
  const [facilitiesModalOpen, setFacilitiesModalOpen] = useState(false);
  const [expandedPackages, setExpandedPackages] = useState<Record<string, boolean>>({});
  const [showMechanismDetail, setShowMechanismDetail] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  const [legalDialog, setLegalDialog] = useState<'privacy' | 'terms' | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<{ url: string; caption: string } | null>(null);
  const [trainerModalOpen, setTrainerModalOpen] = useState(false);
  const [galleryModalOpen, setGalleryModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadData() {
      try {
        const [webSettings, dbProfile, dbPrograms, dbTrainers, dbDemoApps] = await Promise.all([
          fetchWebsiteSettings(),
          fetchInstitutionProfile().catch(() => DEFAULT_INSTITUTION_PROFILE),
          fetchPublicPrograms(),
          fetchPublicTrainers().catch(() => [] as TrainerProfile[]),
          fetchPublicDemoApps().catch(() => [] as DemoAppItem[]),
        ]);
        if (!active) return;
        setSettings(webSettings);
        setInstitutionProfile(dbProfile);
        if (dbTrainers.length > 0) {
          setTrainers(dbTrainers);
        }
        if (dbDemoApps.length > 0) {
          setDemoApps(dbDemoApps);
        }
        const previewParam = new URLSearchParams(window.location.search).get('preview');
        const wantsPalembangPreview =
          previewParam === 'palembang' || previewParam === 'all' || previewParam === 'draft';

        let mergedPrograms = [...dbPrograms];
        if (initialProgramSlug) {
          const alreadyHas = mergedPrograms.some(
            (p) => p.slug === initialProgramSlug || p.id === initialProgramSlug,
          );
          if (!alreadyHas) {
            const directProg = await fetchProgramBySlugOrId(initialProgramSlug).catch(() => null);
            if (directProg) {
              mergedPrograms = [...mergedPrograms, directProg];
            }
          }
        } else if (wantsPalembangPreview) {
          const alreadyHasPalembang = mergedPrograms.some(
            (p) => p.id === PALEMBANG_PROGRAM_ID || p.slug === PALEMBANG_PROGRAM_SLUG,
          );
          if (!alreadyHasPalembang) {
            const draftPalembang = await fetchProgramBySlugOrId(PALEMBANG_PROGRAM_ID).catch(
              () => DEFAULT_PALEMBANG_PROGRAM,
            );
            if (draftPalembang) {
              mergedPrograms = [...mergedPrograms, draftPalembang];
            }
          }
        }

        const visiblePrograms = mergedPrograms
          .filter(
            (p) =>
              p.status !== 'archived' &&
              (p.status !== 'draft' ||
                wantsPalembangPreview ||
                (Boolean(initialProgramSlug) &&
                  (p.slug === initialProgramSlug || p.id === initialProgramSlug))) &&
              ((!p.isFree && p.programType !== 'free_zoom_class') ||
                (Boolean(initialProgramSlug) &&
                  (p.slug === initialProgramSlug || p.id === initialProgramSlug))),
          )
          .sort((a, b) => {
            if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
            if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
            return a.name.localeCompare(b.name);
          });
        if (visiblePrograms.length > 0) {
          setPrograms(visiblePrograms);
          const bySlug = initialProgramSlug
            ? visiblePrograms.find(
                (p) => p.slug === initialProgramSlug || p.id === initialProgramSlug,
              )
            : undefined;
          const featured = bySlug || visiblePrograms.find((p) => p.isFeatured) || visiblePrograms[0];
          setSelectedProgramId(featured.id);
        }

        // Dynamic Free Zoom Classes for Beranda ("Kelas Gratis SAKITA") — separated from paid programs
        let visibleFreeClasses = dbPrograms.filter(
          (p) =>
            (p.isFree === true || p.programType === 'free_zoom_class') &&
            (p.status === 'open' || p.status === 'upcoming'),
        );
        if (isDraftPreviewEnvironment()) {
          const alreadyHasMerangin = visibleFreeClasses.some(
            (p) => p.id === MERANGIN_FREE_CLASS_ID || p.slug === MERANGIN_FREE_CLASS_SLUG,
          );
          if (!alreadyHasMerangin) {
            const meranginDraft = await fetchProgramBySlugOrId(MERANGIN_FREE_CLASS_ID).catch(
              () => DEFAULT_MERANGIN_FREE_CLASS,
            );
            if (meranginDraft && meranginDraft.status !== 'archived') {
              visibleFreeClasses = [...visibleFreeClasses, meranginDraft];
            }
          }
        }
        visibleFreeClasses.sort((a, b) => {
          if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
          return a.name.localeCompare(b.name);
        });
        setFreeClasses(visibleFreeClasses);
      } catch (err) {
        console.warn('Menggunakan konten bawaan sementara:', err);
      }
    }
    void loadData();
    return () => {
      active = false;
    };
  }, [initialProgramSlug]);

  // Smooth scroll to multi-event catalog when entering via /pelatihan
  useEffect(() => {
    if (initialSection !== 'pelatihan') return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById('katalog-pelatihan');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [initialSection]);

  // Escape key & scroll-lock for Facilities Modal and Photo Lightbox
  useEffect(() => {
    if (!facilitiesModalOpen && !previewPhoto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewPhoto) setPreviewPhoto(null);
        else if (facilitiesModalOpen) setFacilitiesModalOpen(false);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [facilitiesModalOpen, previewPhoto]);

  const serverNowMs = useServerClock();
  const activeProgram = programs.find((p) => p.id === selectedProgramId) || programs[0] || DEFAULT_PROGRAM;
  const isFlagshipProgram = activeProgram.id === DEFAULT_PROGRAM.id;
  const programPackages = useMemo(() => getProgramPackages(activeProgram), [activeProgram]);
  const pricingSummary = useMemo(
    () => resolveProgramPackagePricings(programPackages, activeProgram, serverNowMs),
    [programPackages, activeProgram, serverNowMs],
  );
  const primaryPricing = pricingSummary.packages[0] || null;
  const startingPrice = pricingSummary.lowestEffectivePrice;
  const startingNormalPrice = pricingSummary.lowestNormalPrice;
  const hasActiveEarlyBird = pricingSummary.hasAnyActivePromo;
  const activePromo = pricingSummary.promo;
  const promoConfig = activePromo.config;
  const promoTimezoneLabel = getTimezoneShortLabel(promoConfig.timezone);
  const promoDeadlineLabel = promoConfig.endDate ? formatIndoDateShort(promoConfig.endDate) : '';
  const remainingSeats = computeRemainingSeats(
    activeProgram.quota,
    activeProgram.confirmedCount,
    activeProgram.reservedCount,
  );
  const isProgramFull = remainingSeats <= 0;
  const isProgramDraft = activeProgram.status === 'draft';
  const isProgramUpcoming = activeProgram.status === 'upcoming';
  const isProgramClosed = activeProgram.status !== 'open';
  const isNonLodgingBootcamp =
    isFlagshipProgram ||
    (programPackages.length === 1 &&
      programPackages[0]?.includesLodging === false &&
      (activeProgram.format || 'offline') === 'offline');

  const waLink = toWhatsappLink(
    activeProgram.contactWhatsapp || settings.whatsappNumber || '085121634560',
    activeProgram.whatsappMessage?.trim() ||
      (isFlagshipProgram
        ? OFFICIAL_JAMBI_WA_MESSAGE
        : `Assalamu'alaikum, saya tertarik mengikuti ${activeProgram.name} tanggal ${activeProgram.dateLabel} di ${activeProgram.location}. Mohon informasi pendaftarannya.`),
  );

  // Sync dynamic page title, meta tags & JSON-LD structured data for homepage vs dedicated event pages
  useEffect(() => {
    if (isDedicatedEventRoute) {
      const canonicalSlug = encodeURIComponent(activeProgram.slug || activeProgram.id);
      const eventPath = `/pelatihan/${canonicalSlug}`;
      const ogImg =
        activeProgram.bannerUrl?.trim() ||
        activeProgram.hotelGallery?.[0]?.url ||
        institutionProfile.institutionalCoverUrl;
      const absImg = /^https?:\/\//i.test(ogImg)
        ? ogImg
        : `https://sekolahaikita.my.id${ogImg.startsWith('/') ? ogImg : `/${ogImg}`}`;
      const startingPrice = pricingSummary.startingEffectivePrice || activeProgram.price;

      applyPageSeo({
        title: activeProgram.seoTitle?.trim() || `${activeProgram.name} — SEKOLAH AI KITA (SAKITA)`,
        description:
          activeProgram.seoDescription?.trim() ||
          activeProgram.description?.trim() ||
          SEO_DEFAULTS.programs.description,
        path: eventPath,
        imageUrl: ogImg,
        structuredData: {
          '@context': 'https://schema.org',
          '@type': 'EducationEvent',
          name: activeProgram.name,
          description: activeProgram.seoDescription?.trim() || activeProgram.description,
          url: `https://sekolahaikita.my.id${eventPath}`,
          image: absImg,
          startDate: activeProgram.startDateIso,
          endDate: activeProgram.endDateIso,
          eventAttendanceMode:
            activeProgram.format === 'online'
              ? 'https://schema.org/OnlineEventAttendanceMode'
              : 'https://schema.org/OfflineEventAttendanceMode',
          eventStatus: 'https://schema.org/EventScheduled',
          maximumAttendeeCapacity: activeProgram.quota,
          location: {
            '@type': 'Place',
            name: activeProgram.location,
            address: {
              '@type': 'PostalAddress',
              addressLocality: activeProgram.city || activeProgram.location,
              addressCountry: 'ID',
            },
          },
          organizer: {
            '@type': 'Organization',
            name: 'SEKOLAH AI KITA (SAKITA)',
            url: 'https://sekolahaikita.my.id/',
          },
          offers: {
            '@type': 'Offer',
            name: activeProgram.name,
            price: String(startingPrice),
            priceCurrency: 'IDR',
            ...(pricingSummary.promo.cutoffIso
              ? { validThrough: pricingSummary.promo.cutoffIso }
              : {}),
            availability: 'https://schema.org/LimitedAvailability',
            url: `https://sekolahaikita.my.id${eventPath}/daftar`,
          },
        },
      });
    } else {
      applyPageSeo({
        title: SEO_DEFAULTS.home.title,
        description: SEO_DEFAULTS.home.description,
        path: '/',
        imageUrl: institutionProfile.institutionalCoverUrl,
      });
    }
  }, [
    isDedicatedEventRoute,
    activeProgram,
    institutionProfile.institutionalCoverUrl,
    pricingSummary.startingEffectivePrice,
    pricingSummary.promo.cutoffIso,
  ]);

  // Filter mentors assigned to the active event
  const activeEventTrainers = useMemo(() => {
    if (!activeProgram.mentorIds || activeProgram.mentorIds.length === 0) {
      return trainers;
    }
    const byId = new Map(trainers.map((t) => [t.id, t]));
    const assigned = activeProgram.mentorIds
      .map((id) => byId.get(id))
      .filter((t): t is TrainerProfile => Boolean(t));
    return assigned.length > 0 ? assigned : trainers;
  }, [activeProgram.mentorIds, trainers]);

  const filteredCatalogPrograms = useMemo(() => {
    return programs.filter((prog) => {
      if (eventFilter === 'open') return prog.status === 'open';
      if (eventFilter === 'upcoming') return prog.status === 'upcoming';
      if (eventFilter === 'offline') return (prog.format || 'offline') === 'offline';
      if (eventFilter === 'online') return prog.format === 'online' || prog.format === 'hybrid';
      return true;
    });
  }, [programs, eventFilter]);

  const isPrimaryShowcase = activeProgram.isFeatured && !initialProgramSlug;
  const heroHeadline =
    activeProgram.headline?.trim() ||
    (isPrimaryShowcase ? settings.heroHeadline : activeProgram.name);
  const heroSubheadline =
    activeProgram.subheadline?.trim() ||
    (isPrimaryShowcase
      ? settings.heroSubheadline
      : `${activeProgram.durationLabel} · ${activeProgram.location}`);
  // NEVER reuse Jambi's global banner on a dedicated other-city event page
  const heroBannerUrl = isDedicatedEventRoute
    ? activeProgram.bannerUrl?.trim() || ''
    : activeProgram.bannerUrl?.trim() || settings.bannerUrl;

  const projects = useMemo(
    () =>
      activeProgram.curriculum && activeProgram.curriculum.length > 0
        ? activeProgram.curriculum
        : isFlagshipProgram
          ? settings.projects?.length
            ? settings.projects
            : DEFAULT_WEBSITE_SETTINGS.projects
          : [],
    [activeProgram.curriculum, isFlagshipProgram, settings.projects],
  );

  const dayTabs: DayScheduleView[] = useMemo(() => {
    if (activeProgram.daySchedules && activeProgram.daySchedules.length > 0) {
      return activeProgram.daySchedules.map((d) => ({
        dayLabel: d.dayLabel,
        dateNote: d.dateNote || activeProgram.dateLabel,
        focusTitle: d.focusTitle,
        summary: d.summary,
        highlights: d.highlights || [],
      }));
    }
    if (isFlagshipProgram) {
      return INITIAL_JAMBI_DAY_SCHEDULES.map((d) => ({
        dayLabel: d.dayLabel,
        dateNote: d.dateNote || activeProgram.dateLabel,
        focusTitle: d.focusTitle,
        summary: d.summary,
        highlights: d.highlights || [],
      }));
    }
    return [];
  }, [activeProgram.daySchedules, activeProgram.dateLabel, isFlagshipProgram]);

  const liveDemoApps = useMemo(
    () =>
      demoApps
        .filter((app) => app.isVisible && app.status === 'demo_tersedia' && isSafeHttpUrl(app.demoUrl))
        .sort((a, b) => a.orderNumber - b.orderNumber),
    [demoApps],
  );

  const venueFacilities = useMemo(() => {
    if (activeProgram.facilities && activeProgram.facilities.length > 0) {
      return activeProgram.facilities;
    }
    if (primaryPricing?.packageOption.confirmedFacilities?.length) {
      return primaryPricing.packageOption.confirmedFacilities;
    }
    return INITIAL_FACILITIES;
  }, [activeProgram.facilities, primaryPricing]);

  const rawFaqs = settings.faqs?.length ? settings.faqs : DEFAULT_WEBSITE_SETTINGS.faqs;
  const faqs = useMemo(() => {
    const cleanList = rawFaqs.filter(
      (item) => item.question.trim().length > 0 && item.answer.trim().length > 0,
    );
    if (isFlagshipProgram) return cleanList;
    const cityShort = (activeProgram.city || activeProgram.location || '').split(',')[0].trim();
    return cleanList.map((item) => {
      const qLower = item.question.toLowerCase();
      if (qLower.includes('kapan dan di mana pelatihan jambi')) {
        return {
          question: `Kapan dan di mana pelatihan ${cityShort || activeProgram.name} dilaksanakan?`,
          answer: `${activeProgram.name} dilaksanakan selama ${activeProgram.durationLabel} pada ${activeProgram.dateLabel}, bertempat di ${activeProgram.location}.`,
        };
      }
      if (qLower.includes('berapa biaya pelatihan') && qLower.includes('early bird')) {
        return {
          question: item.question,
          answer: hasActiveEarlyBird && promoDeadlineLabel
            ? `Biaya pelatihan tersedia dalam satu paket tunggal: harga promo Early Bird ${formatRupiah(startingPrice)}${startingNormalPrice > startingPrice ? ` (hemat ${formatRupiah(startingNormalPrice - startingPrice)})` : ''} yang berlaku hingga ${promoDeadlineLabel} pukul 23.59 ${promoTimezoneLabel}. ${promoConfig.normalPriceNotice || `Harga normal ${formatRupiah(startingNormalPrice)}.`}`
            : `Biaya pelatihan untuk ${activeProgram.name} adalah ${startingPrice === 0 ? 'Gratis' : formatRupiah(startingPrice)} per peserta.`,
        };
      }
      if (qLower.includes('apa saja fasilitas yang didapatkan')) {
        return {
          question: item.question,
          answer: `Peserta mendapatkan fasilitas lengkap di ${activeProgram.location}: ${venueFacilities.join(', ')}.`,
        };
      }
      if (qLower.includes('pendaftaran tanpa pembayaran')) {
        return {
          question: item.question,
          answer: promoDeadlineLabel
            ? `Tidak. Harga promo Early Bird ${formatRupiah(startingPrice)} hanya berlaku bagi peserta yang menyelesaikan pembayaran paling lambat ${promoDeadlineLabel} pukul 23.59 ${promoTimezoneLabel}. Jika pembayaran dilakukan setelah batas tersebut, sistem akan menerapkan harga normal ${formatRupiah(startingNormalPrice)}.`
            : item.answer,
        };
      }
      return item;
    });
  }, [
    rawFaqs,
    isFlagshipProgram,
    activeProgram.city,
    activeProgram.location,
    activeProgram.name,
    activeProgram.durationLabel,
    activeProgram.dateLabel,
    hasActiveEarlyBird,
    promoDeadlineLabel,
    startingPrice,
    startingNormalPrice,
    promoTimezoneLabel,
    promoConfig.normalPriceNotice,
    venueFacilities,
  ]);
  const moduleCount = projects.length || activeProgram.projectCount;

  const heroHeadlineLines = heroHeadline
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  // Strict per-event hotel gallery isolation: Palembang NEVER inherits Hotel Grand Makmur Jambi photos
  const eventOwnHotelGallery = Array.isArray(activeProgram.hotelGallery)
    ? activeProgram.hotelGallery.filter((item) => item && item.url && item.url.trim().length > 0)
    : [];
  const allowGlobalGrandMakmurFallback =
    isFlagshipProgram || activeProgram.location.toLowerCase().includes('grand makmur');
  const hotelGallery =
    eventOwnHotelGallery.length > 0
      ? eventOwnHotelGallery
      : allowGlobalGrandMakmurFallback
        ? settings.hotelGallery || []
        : [];
  const showHotelGallery = hotelGallery.length > 0;
  const safeHotelIdx = hotelGallery.length > 0 ? activeHotelIdx % hotelGallery.length : 0;
  const activeHotelPhoto = hotelGallery[safeHotelIdx];

  const multiCityBootcamps = useMemo(() => {
    return programs.filter(
      (p) =>
        p.status !== 'archived' &&
        !p.isFree &&
        p.programType !== 'free_zoom_class' &&
        (p.format || 'offline') === 'offline',
    );
  }, [programs]);

  useEffect(() => {
    setActiveDayTab(0);
  }, [activeProgram.id]);

  useEffect(() => {
    trackMetaViewContent({
      programId: activeProgram.id,
      programName: activeProgram.name,
      price: startingPrice,
    });
  }, [activeProgram.id, activeProgram.name, startingPrice]);

  const handleTrackWhatsappClick = (source: string) => {
    trackMetaContact({
      source,
      programName: activeProgram.name,
    });
  };

  const showMentorSection = Boolean(
    settings.mentor && settings.mentor.enabled && settings.mentor.name.trim().length > 0,
  );

  const selectProgram = (prog: Program, scrollToTop = false) => {
    setSelectedProgramId(prog.id);
    const nextPath = `/pelatihan/${encodeURIComponent(prog.slug || prog.id)}`;
    navigate(nextPath);
    if (scrollToTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleCopyProgramLink = async (prog: Program) => {
    const shareUrl = `${window.location.origin}/pelatihan/${encodeURIComponent(prog.slug || prog.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast('success', 'Link pelatihan berhasil disalin', shareUrl);
    } catch {
      toast('info', 'Salin link pelatihan', shareUrl);
    }
  };

  const goToRegister = (programId?: string, packageCode?: TrainingPackageCode) => {
    const targetProg = programId
      ? programs.find((p) => p.id === programId || p.slug === programId) || activeProgram
      : activeProgram;
    const slugSegment = encodeURIComponent(targetProg.slug || targetProg.id);
    const params = new URLSearchParams();
    if (packageCode) params.set('paket', packageCode);
    const qs = params.toString();
    navigate(`/pelatihan/${slugSegment}/daftar${qs ? `?${qs}` : ''}`);
  };

  const togglePackageDetails = (code: string) => {
    setExpandedPackages((prev) => ({ ...prev, [code]: !prev[code] }));
  };

  const isAnyModalOpen =
    Boolean(legalDialog) ||
    Boolean(previewPhoto) ||
    facilitiesModalOpen ||
    trainerModalOpen ||
    galleryModalOpen;

  const activeDay = dayTabs[activeDayTab] || dayTabs[0];
  const isActiveDayFriday = Boolean(activeDay?.dateNote?.toLowerCase().includes('jumat'));
  const activeDailyTimetable = isActiveDayFriday
    ? FRIDAY_SESSION_TIMETABLE
    : DAILY_SESSION_TIMETABLE;

  const heroPrimaryCtaLabel = isProgramDraft
    ? 'Draft Preview (Belum Dibuka)'
    : isProgramUpcoming
      ? 'Segera Dibuka'
      : isProgramClosed
        ? 'Pendaftaran Ditutup'
        : isProgramFull
          ? 'Daftar Tunggu'
          : 'Daftar Pelatihan Sekarang';

  const pricingPrimaryCtaLabel = isProgramDraft
    ? 'Draft Preview (Belum Dibuka)'
    : isProgramUpcoming
      ? 'Segera Dibuka'
      : isProgramClosed
        ? 'Pendaftaran Ditutup'
        : isProgramFull
          ? 'Daftar Tunggu Pelatihan'
          : hasActiveEarlyBird
            ? promoConfig.ctaLabel || 'Daftar & Amankan Harga Promo'
            : 'Daftar Pelatihan Sekarang';

  return (
    <div id="beranda" className="min-h-screen overflow-x-hidden bg-[#080F1D] text-[#F8FAFC]">
      {/* =====================================================================
          TOP NAVIGATION (V5.0 Institutional Multi-Page Navigation)
         ===================================================================== */}
      <SiteHeader
        navigate={navigate}
        activeRoute={isDedicatedEventRoute ? 'pelatihan' : 'beranda'}
        logoUrl={settings.logoUrl}
        brandName={settings.brandName || 'SAKITA'}
      />

      <main>
        {/* Draft Preview Notice Bar (for Admin review before publishing) */}
        {isProgramDraft && (
          <div className="border-b border-amber-500/40 bg-amber-500/12">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs sm:px-6 lg:px-8">
              <div className="flex items-center gap-2 text-amber-200">
                <span className="rounded border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-100">
                  DRAFT PREVIEW
                </span>
                <span>
                  Halaman <strong>{activeProgram.name}</strong> sedang dalam status draft untuk peninjauan administrator dan belum menerima pendaftaran publik.
                </span>
              </div>
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-500/20 px-3 py-1 font-semibold text-amber-100 transition-colors hover:bg-amber-500/30"
              >
                <span>Publikasikan via Dashboard Admin</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        )}

        {/* Dedicated Event Context Bar */}
        {isDedicatedEventRoute && (
          <div className="border-b border-slate-800/90 bg-[#0B1528]">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs sm:px-6 lg:px-8">
              <div className="flex flex-wrap items-center gap-2 text-[#CBD5E1]">
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="inline-flex items-center gap-1 font-semibold text-[#22D3EE] transition-colors hover:text-[#67E8F9]"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Beranda SAKITA</span>
                </button>
                <span className="text-slate-600" aria-hidden="true">
                  /
                </span>
                <span className="font-medium text-white">{activeProgram.name}</span>
                {activeProgram.format && (
                  <>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-400">
                      {getProgramFormatLabel(activeProgram.format)}
                    </span>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => void handleCopyProgramLink(activeProgram)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#080F1D] px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition-colors hover:border-[#22D3EE] hover:text-[#22D3EE]"
              >
                <Copy className="h-3 w-3" />
                <span>Salin Link Pelatihan</span>
              </button>
            </div>
          </div>
        )}

        {/* ===================================================================
            01. HERO SECTION (Broad Inclusive Positioning + Jambi Executive Card)
           =================================================================== */}
        <section className="relative overflow-hidden border-b border-slate-800/80 sakita-grid-bg py-8 sm:py-10 lg:py-12">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-[#D4AF37]/10 via-[#22D3EE]/6 to-transparent"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-12 lg:gap-10">
              {/* Left Copy Column */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-7"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <p className="font-mono text-xs font-semibold uppercase tracking-[0.15em] text-[#22D3EE]">
                    SEKOLAH AI KITA (SAKITA) · BELAJAR. BERKARYA. MENGHASILKAN.
                  </p>
                  {hasActiveEarlyBird && (
                    <span className="inline-flex items-center rounded-md border border-[#D4AF37]/50 bg-[#D4AF37]/12 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#EBD077]">
                      {promoConfig.name || 'EARLY BIRD SPECIAL'}
                    </span>
                  )}
                </div>

                <h1
                  className="mt-3 font-display font-bold tracking-tight text-[#F8FAFC] [text-wrap:balance]"
                  style={{ fontSize: 'clamp(2.05rem, 3.6vw, 3.35rem)', lineHeight: 1.09 }}
                >
                  {heroHeadlineLines.length >= 2 ? (
                    <>
                      <span className="block">{heroHeadlineLines[0]}</span>
                      <span className="mt-1 block text-[#EBD077]">
                        {heroHeadlineLines.slice(1).join(' ')}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="block">{heroHeadline}</span>
                      <span className="mt-1 block text-[#EBD077]">Tanpa Harus Bisa Coding.</span>
                    </>
                  )}
                </h1>

                <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#E2E8F0] sm:text-base [text-wrap:balance]">
                  {isDedicatedEventRoute && activeProgram.description
                    ? activeProgram.description
                    : heroSubheadline}
                </p>

                <p className="mt-2.5 font-display text-sm font-semibold text-[#22D3EE] sm:text-[15px]">
                  “Dari Pengguna Teknologi Menjadi Pencipta Teknologi.”
                </p>

                {/* Primary & Secondary CTAs */}
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={isProgramClosed}
                    onClick={() => goToRegister()}
                    className={`inline-flex h-12 items-center justify-center gap-2 rounded-xl px-6 text-sm font-bold text-[#080F1D] transition-all disabled:opacity-50 whitespace-nowrap shrink-0 ${
                      hasActiveEarlyBird && !isProgramClosed && !isProgramUpcoming && !isProgramFull
                        ? 'bg-gradient-to-r from-[#D4AF37] to-[#E5C55C] hover:brightness-105'
                        : 'bg-[#22D3EE] hover:bg-[#22D3EE]/90'
                    }`}
                  >
                    <span>{heroPrimaryCtaLabel}</span>
                    {!isProgramClosed && <ArrowRight className="h-4 w-4" />}
                  </button>
                  <a
                    href="#demo-aplikasi"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#22D3EE]/45 bg-[#0F172A]/90 px-5 text-sm font-semibold text-[#22D3EE] transition-colors hover:border-[#22D3EE] hover:bg-[#0F172A] whitespace-nowrap shrink-0"
                  >
                    <span>Lihat Aplikasi yang Bisa Kamu Buat</span>
                  </a>
                </div>

                <p className="mt-2.5 text-xs text-[#94A3B8]">
                  Terbuka untuk semua kalangan dan profesi · Tidak harus berlatar belakang IT.
                </p>

                {/* 5 Concise Highlights */}
                <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                  {[
                    isFlagshipProgram ? '3 Hari Pelatihan Intensif' : activeProgram.durationLabel,
                    `${moduleCount} Target Proyek Digital`,
                    'Praktik Bersama Mentor',
                    'Ramah Pemula',
                    'Tanpa Harus Coding',
                  ].map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-2 rounded-xl border border-slate-800/90 bg-[#0F172A]/80 px-2.5 py-2 text-[11px] font-medium text-[#E2E8F0]"
                    >
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                      <span className="leading-tight">{item}</span>
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* Right Column: Executive Bootcamp & Early Bird Card */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-5"
              >
                {heroBannerUrl ? (
                  <div
                    className={`overflow-hidden rounded-2xl border bg-gradient-to-b from-[#0F1C34]/95 to-[#0A1324] ${
                      hasActiveEarlyBird
                        ? 'border-[#D4AF37]/45 shadow-[0_24px_60px_-28px_rgba(212,175,55,0.22)]'
                        : 'border-slate-700/80 shadow-[0_24px_60px_-28px_rgba(34,211,238,0.2)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewPhoto({
                          url: heroBannerUrl,
                          caption: `Poster Resmi — ${activeProgram.name}`,
                        })
                      }
                      aria-label={`Perbesar poster resmi ${activeProgram.name}`}
                      className="group relative block w-full overflow-hidden border-b border-slate-800/90 bg-[#061022] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
                    >
                      <ResolvedAssetImage
                        src={heroBannerUrl}
                        alt={`Poster Resmi ${activeProgram.name}`}
                        loading="eager"
                        className="mx-auto max-h-[430px] w-full object-contain transition-transform duration-300 group-hover:scale-[1.015]"
                      />
                      <span className="pointer-events-none absolute right-3 bottom-3 rounded-lg border border-slate-700/80 bg-[#080F1D]/85 px-2.5 py-1 text-[11px] font-semibold text-[#F8FAFC] backdrop-blur-sm">
                        Klik untuk perbesar poster
                      </span>
                    </button>

                    <div className="p-4 sm:p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p
                            className={`font-mono text-[10px] font-bold uppercase tracking-[0.14em] ${
                              hasActiveEarlyBird ? 'text-[#EBD077]' : 'text-[#22D3EE]'
                            }`}
                          >
                            {hasActiveEarlyBird
                              ? promoConfig.name || 'EARLY BIRD SPECIAL'
                              : 'INVESTASI PELATIHAN'}
                          </p>
                          <div className="mt-1 flex flex-wrap items-baseline gap-2">
                            <span
                              className={`font-mono text-2xl font-bold tracking-tight tabular-nums ${
                                hasActiveEarlyBird ? 'text-[#EBD077]' : 'text-[#F8FAFC]'
                              }`}
                            >
                              {startingPrice === 0 ? 'Gratis' : formatRupiah(startingPrice)}
                            </span>
                            {hasActiveEarlyBird &&
                              promoConfig.showStrikethrough &&
                              startingNormalPrice > startingPrice && (
                                <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                                  {formatRupiah(startingNormalPrice)}
                                </span>
                              )}
                          </div>
                        </div>

                        {hasActiveEarlyBird &&
                          promoConfig.showSavings &&
                          startingNormalPrice > startingPrice && (
                            <span className="rounded border border-[#10B981]/40 bg-[#10B981]/12 px-2 py-1 font-mono text-[10px] font-bold text-[#34D399] tabular-nums">
                              Hemat {formatRupiah(startingNormalPrice - startingPrice)}
                              {primaryPricing && primaryPricing.savingsPercentage > 0
                                ? ` (${primaryPricing.savingsPercentage}%)`
                                : ''}
                            </span>
                          )}
                      </div>

                      {hasActiveEarlyBird &&
                        promoConfig.showCountdown &&
                        activePromo.cutoffIso && (
                          <div className="mt-3">
                            <CountdownTimer
                              targetIso={activePromo.cutoffIso}
                              nowMs={serverNowMs}
                              variant="promo"
                              compact
                              hideWhenExpired
                              title={
                                promoDeadlineLabel
                                  ? `Promo Berakhir · ${promoDeadlineLabel} Pukul 23.59`
                                  : 'Batas Waktu Early Bird'
                              }
                              timezoneLabel={promoTimezoneLabel}
                            />
                          </div>
                        )}
                    </div>
                  </div>
                ) : (
                  <div
                    className={`rounded-2xl border bg-gradient-to-b from-[#0F1C34]/95 to-[#0A1324] p-5 sm:p-6 ${
                      hasActiveEarlyBird
                        ? 'border-[#D4AF37]/45 shadow-[0_24px_60px_-28px_rgba(212,175,55,0.22)]'
                        : 'border-slate-700/80 shadow-[0_24px_60px_-28px_rgba(34,211,238,0.2)]'
                    }`}
                  >
                    {/* Top Program & Promo Header */}
                    <div className="border-b border-slate-800/90 pb-4">
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`font-mono text-[11px] font-bold uppercase tracking-[0.14em] ${
                            hasActiveEarlyBird ? 'text-[#EBD077]' : 'text-[#22D3EE]'
                          }`}
                        >
                          {hasActiveEarlyBird
                            ? promoConfig.name || 'EARLY BIRD SPECIAL'
                            : 'INVESTASI PELATIHAN'}
                        </p>
                        <span
                          className={`text-[11px] font-semibold ${
                            isProgramUpcoming
                              ? 'text-[#22D3EE]'
                              : isProgramClosed || isProgramFull
                                ? 'text-amber-400'
                                : 'text-[#34D399]'
                          }`}
                        >
                          {isProgramDraft
                            ? 'Draft Preview'
                            : isProgramUpcoming
                              ? 'Segera Dibuka'
                              : isProgramClosed
                                ? 'Ditutup'
                                : isProgramFull
                                  ? 'Daftar Tunggu'
                                  : 'Pendaftaran Dibuka'}
                        </span>
                      </div>

                      <h2 className="mt-1.5 font-display text-base font-bold text-[#F8FAFC] sm:text-lg">
                        {activeProgram.name}
                      </h2>

                      {hasActiveEarlyBird &&
                        promoConfig.showStrikethrough &&
                        startingNormalPrice > startingPrice && (
                          <div className="mt-2.5 flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                              {formatRupiah(startingNormalPrice)}
                            </span>
                            {promoConfig.showSavings && (
                              <span className="rounded border border-[#10B981]/40 bg-[#10B981]/12 px-2 py-0.5 font-mono text-[10px] font-bold text-[#34D399] tabular-nums">
                                Hemat {formatRupiah(startingNormalPrice - startingPrice)}
                                {primaryPricing && primaryPricing.savingsPercentage > 0
                                  ? ` (${primaryPricing.savingsPercentage}%)`
                                  : ''}
                              </span>
                            )}
                          </div>
                        )}

                      <div className="mt-1 flex items-baseline gap-2">
                        <p
                          className={`font-mono text-3xl font-bold tracking-tight tabular-nums sm:text-4xl ${
                            hasActiveEarlyBird ? 'text-[#EBD077]' : 'text-[#F8FAFC]'
                          }`}
                        >
                          {startingPrice === 0 ? 'Gratis' : formatRupiah(startingPrice)}
                        </p>
                        <span className="text-xs text-[#94A3B8]">/ peserta</span>
                      </div>

                      {hasActiveEarlyBird && promoConfig.normalPriceNotice && (
                        <p className="mt-1 text-xs font-medium text-[#CBD5E1]">
                          {promoConfig.normalPriceNotice}
                        </p>
                      )}

                      {hasActiveEarlyBird &&
                        promoConfig.showCountdown &&
                        activePromo.cutoffIso && (
                          <div className="mt-3.5">
                            <CountdownTimer
                              targetIso={activePromo.cutoffIso}
                              nowMs={serverNowMs}
                              variant="promo"
                              compact
                              hideWhenExpired
                              title={
                                promoDeadlineLabel
                                  ? `Promo Berakhir · ${promoDeadlineLabel} Pukul 23.59`
                                  : 'Batas Waktu Early Bird'
                              }
                              timezoneLabel={promoTimezoneLabel}
                            />
                          </div>
                        )}
                    </div>

                    {/* Schedule & Venue Info */}
                    <dl className="mt-4 space-y-2 text-xs sm:text-[13px]">
                      <div className="flex items-center justify-between gap-3">
                        <dt className="inline-flex items-center gap-2 text-[#94A3B8]">
                          <Calendar className="h-3.5 w-3.5 text-[#22D3EE]" />
                          <span>Tanggal</span>
                        </dt>
                        <dd className="font-semibold text-[#F8FAFC] text-right">
                          {activeProgram.dateLabel}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="inline-flex items-center gap-2 text-[#94A3B8]">
                          <Clock className="h-3.5 w-3.5 text-[#22D3EE]" />
                          <span>Waktu</span>
                        </dt>
                        <dd className="font-semibold text-[#F8FAFC] text-right">
                          {activeProgram.durationLabel}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="inline-flex items-center gap-2 text-[#94A3B8]">
                          <MapPin className="h-3.5 w-3.5 text-[#22D3EE]" />
                          <span>Lokasi</span>
                        </dt>
                        <dd className="font-semibold text-[#F8FAFC] text-right">
                          {activeProgram.location}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="inline-flex items-center gap-2 text-[#94A3B8]">
                          <Users className="h-3.5 w-3.5 text-[#22D3EE]" />
                          <span>Kuota</span>
                        </dt>
                        <dd className="font-semibold text-[#EBD077] tabular-nums">
                          Kuota Terbatas {activeProgram.quota} Peserta
                        </dd>
                      </div>
                    </dl>

                    {isNonLodgingBootcamp && (
                      <p className="mt-3.5 rounded-lg border border-slate-800 bg-[#080F1D]/80 px-3 py-2 text-[11px] text-[#94A3B8]">
                        Biaya pelatihan <strong className="text-[#E2E8F0]">tidak termasuk penginapan</strong>. Termasuk ruang pelatihan hotel, makan siang, coffee break, dan pendampingan penuh 3 hari.
                      </p>
                    )}

                    {/* Live Demo Quick Access */}
                    {liveDemoApps.length > 0 && (
                      <div className="mt-4 border-t border-slate-800/90 pt-3.5">
                        <p className="text-[11px] font-medium text-[#CBD5E1]">
                          Coba langsung contoh aplikasi yang bisa kamu buat:
                        </p>
                        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {liveDemoApps.slice(0, 2).map((app) => (
                            <a
                              key={app.id}
                              href={app.demoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() =>
                                trackMetaViewDemoApp({
                                  appName: app.name,
                                  appCategory: app.category,
                                })
                              }
                              className="inline-flex h-9 items-center justify-between gap-2 rounded-lg border border-slate-700/90 bg-[#080F1D]/85 px-3 text-xs font-semibold text-[#F8FAFC] transition-colors hover:border-[#22D3EE] hover:text-[#22D3EE]"
                            >
                              <span className="truncate">{app.name}</span>
                              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#22D3EE]" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            01B. MENGENAL SAKITA — COMPACT INSTITUTIONAL INTRO (V5.0)
           =================================================================== */}
        {!isDedicatedEventRoute && (
          <section
            aria-label="Mengenal SAKITA"
            className="border-b border-slate-800/80 bg-[#0B192E] py-10 sm:py-12"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4B77C]">
                    {institutionProfile.homeLabel || 'MENGENAL SAKITA'}
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#FFFFFF] sm:text-[28px] sm:leading-[1.22] [text-wrap:balance]">
                    {institutionProfile.homeHeadline}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
                    {institutionProfile.homeDescription}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => navigate('/tentang')}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#D4B77C]/60 bg-[#D4B77C]/10 px-4 text-xs font-semibold text-[#D4B77C] transition-colors hover:bg-[#D4B77C] hover:text-[#0B192E] sm:text-sm whitespace-nowrap"
                    >
                      <span>Mengenal SAKITA Lebih Dekat</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/kelas-gratis')}
                      className="inline-flex h-10 items-center justify-center rounded-lg px-3 text-xs font-medium text-[#CBD5E1] underline-offset-4 transition-colors hover:text-[#FFFFFF] hover:underline sm:text-sm whitespace-nowrap"
                    >
                      Lihat Kelas Gratis
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-7">
                  {(institutionProfile.homePrinciples?.length
                    ? institutionProfile.homePrinciples
                    : DEFAULT_INSTITUTION_PROFILE.homePrinciples
                  )
                    .slice(0, 3)
                    .map((principleLabel, idx) => {
                      const Icon = HOME_PRINCIPLE_ICONS[idx % HOME_PRINCIPLE_ICONS.length];
                      const principleNotes = [
                        'Konsep, logika, dan alur kerja AI dijelaskan secara runtut agar benar-benar dimengerti.',
                        'Praktik langsung menyelesaikan proyek nyata hingga terbiasa mengatasi kendala sendiri.',
                        'Mampu menciptakan karya digital dan melanjutkan ke bidang AI baru secara mandiri.',
                      ];
                      return (
                        <div
                          key={`${principleLabel}-${idx}`}
                          className="flex flex-col justify-between rounded-xl border border-[#D4B77C]/20 bg-[#081324] p-4 transition-colors hover:border-[#D4B77C]/45"
                        >
                          <div>
                            <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D4B77C]/30 bg-[#D4B77C]/10 text-[#D4B77C]">
                              <Icon className="h-4 w-4" />
                            </div>
                            <h3 className="mt-3.5 text-xs font-bold tracking-[0.08em] text-[#FFFFFF] uppercase">
                              {principleLabel}
                            </h3>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">
                              {principleNotes[idx] || ''}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ===================================================================
            02. BRAND POSITIONING STRIP + MULTI-EVENT CATALOG
           =================================================================== */}
        <section className="border-b border-slate-800/80 bg-[#0B1426] py-7 sm:py-9">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.15em] text-[#EBD077]">
                  Satu Keterampilan, Ribuan Kemungkinan.
                </p>
                <h2 className="mt-1.5 font-display text-xl font-bold tracking-tight text-[#F8FAFC] sm:text-2xl [text-wrap:balance]">
                  Platform Pelatihan AI Praktis untuk Semua Kalangan.
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
                  SAKITA bukan hanya tempat belajar membuat aplikasi sekolah dan pesantren —
                  meski sektor pendidikan tetap menjadi salah satu keunggulan utama kami. Di sini,
                  siapa pun belajar menciptakan berbagai produk digital nyata menggunakan AI.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:col-span-7">
                {V4_PRODUCT_TYPES.map((type) => (
                  <div
                    key={type}
                    className="flex items-center gap-2 rounded-xl border border-slate-800 bg-[#080F1D]/80 px-3 py-2.5 text-xs font-medium text-[#E2E8F0]"
                  >
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#D4AF37]" aria-hidden="true" />
                    <span className="leading-snug">{type}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Multi-City Training Picker ("Pilih Kota Pelatihanmu") — Dynamic from programs */}
            {!isDedicatedEventRoute && multiCityBootcamps.length >= 2 && (
              <div id="pilih-kota" className="mt-7 border-t border-slate-800 pt-7">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#D4B77C]">
                      MULTI-CITY TRAINING SAKITA
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#FFFFFF] sm:text-3xl">
                      Pilih Kota Pelatihanmu
                    </h3>
                    <p className="mt-1 text-sm text-[#CBD5E1]">
                      Satu Kualitas Pembelajaran, Berbagai Pilihan Lokasi.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/pelatihan')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4B77C] hover:underline sm:text-sm"
                  >
                    <span>Lihat Semua Program</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                  {multiCityBootcamps.map((cityProg) => {
                    const cityPricing = resolveProgramPackagePricings(
                      getProgramPackages(cityProg),
                      cityProg,
                      serverNowMs,
                    );
                    const cityDeadline = cityPricing.promo.config.endDate
                      ? formatIndoDateShort(cityPricing.promo.config.endDate)
                      : '';
                    const cityLabel =
                      (cityProg.city || '').split(',')[0].trim() ||
                      (cityProg.location.toLowerCase().includes('palembang')
                        ? 'Palembang'
                        : cityProg.location.toLowerCase().includes('jambi')
                          ? 'Jambi'
                          : cityProg.location);
                    const isCityDraft = cityProg.status === 'draft';
                    return (
                      <article
                        key={cityProg.id}
                        className="flex flex-col justify-between rounded-2xl border border-[#D4B77C]/30 bg-gradient-to-b from-[#0F1C34]/95 to-[#081324] p-5 transition-colors hover:border-[#D4B77C]/65 sm:p-6"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#D4B77C]">
                              {cityProg.city || cityLabel}
                            </span>
                            <span
                              className={`text-[11px] font-semibold ${
                                isCityDraft
                                  ? 'text-amber-300'
                                  : cityProg.status === 'open'
                                    ? 'text-[#34D399]'
                                    : 'text-[#22D3EE]'
                              }`}
                            >
                              {getProgramStatusLabel(cityProg.status)}
                            </span>
                          </div>
                          <h4 className="mt-2 font-display text-lg font-bold text-[#FFFFFF] sm:text-xl">
                            SAKITA Intensive AI Bootcamp — {cityLabel}
                          </h4>
                          <dl className="mt-3.5 space-y-1.5 text-xs text-[#CBD5E1] sm:text-sm">
                            <div className="flex items-center gap-2">
                              <Calendar className="h-3.5 w-3.5 shrink-0 text-[#D4B77C]" />
                              <span>{cityProg.dateLabel}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#D4B77C]" />
                              <span>{cityProg.location}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Users className="h-3.5 w-3.5 shrink-0 text-[#D4B77C]" />
                              <span>Kuota {cityProg.quota} peserta</span>
                            </div>
                          </dl>

                          <div className="mt-4 rounded-xl border border-slate-800 bg-[#080F1D]/85 p-3.5">
                            {cityPricing.hasAnyActivePromo ? (
                              <>
                                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#EBD077]">
                                  Harga Promo{cityDeadline ? ` hingga ${cityDeadline}` : ''}
                                </p>
                                <div className="mt-1 flex items-baseline gap-2">
                                  <span className="font-mono text-xl font-bold text-[#EBD077] tabular-nums">
                                    {formatRupiah(cityPricing.lowestEffectivePrice)}
                                  </span>
                                  {cityPricing.lowestNormalPrice > cityPricing.lowestEffectivePrice && (
                                    <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                                      {formatRupiah(cityPricing.lowestNormalPrice)}
                                    </span>
                                  )}
                                </div>
                              </>
                            ) : (
                              <>
                                <p className="text-[11px] text-[#94A3B8]">Biaya Pelatihan</p>
                                <p className="mt-0.5 font-mono text-xl font-bold text-[#FFFFFF] tabular-nums">
                                  {formatRupiah(cityPricing.lowestEffectivePrice)}
                                </p>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="mt-5">
                          <button
                            type="button"
                            onClick={() => selectProgram(cityProg, true)}
                            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#D4B77C] px-4 text-xs font-bold text-[#0B192E] transition-colors hover:bg-[#E2C994] sm:text-sm"
                          >
                            <span>Lihat Pelatihan {cityLabel}</span>
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Kelas Gratis SAKITA (Compact dedicated section separated from paid bootcamps) */}
            {!isDedicatedEventRoute && freeClasses.length > 0 && (
              <div id="kelas-gratis-beranda" className="mt-7 border-t border-slate-800 pt-7">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-emerald-400">
                      FREE ZOOM CLASS · GRATIS (Rp0)
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#FFFFFF] sm:text-3xl">
                      Kelas Gratis SAKITA
                    </h3>
                    <p className="mt-1 text-sm text-[#CBD5E1]">
                      Mulai Perjalanan Belajar AI Bersama Kami.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/kelas-gratis')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4B77C] hover:underline sm:text-sm"
                  >
                    <span>Lihat Halaman Kelas Gratis</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                  {freeClasses.map((fc) => {
                    const isFcDraft = fc.status === 'draft';
                    const hasBonus = Boolean(fc.freeBonusTitle?.trim() || fc.freeBonusPoints?.length);
                    return (
                      <article
                        key={fc.id}
                        className="flex flex-col justify-between rounded-2xl border border-emerald-500/25 bg-gradient-to-b from-[#0D1E38]/95 to-[#081324] p-5 transition-colors hover:border-[#D4B77C]/60 sm:p-6"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1 rounded border border-emerald-400/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                                <Video className="h-3 w-3" />
                                <span>{fc.batchLabel || 'FREE ZOOM CLASS'}</span>
                              </span>
                              <span className="rounded border border-[#D4B77C]/35 bg-[#D4B77C]/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#E2C994]">
                                GRATIS
                              </span>
                              {isFcDraft && (
                                <span className="rounded border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                                  DRAFT PREVIEW
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] font-semibold text-emerald-300">
                              {getProgramStatusLabel(fc.status)}
                            </span>
                          </div>

                          <h4 className="mt-3 font-display text-lg font-bold text-[#FFFFFF] sm:text-xl">
                            {fc.name}
                          </h4>
                          {fc.theme?.trim() && (
                            <p className="mt-1 text-xs font-medium text-[#E2C994] sm:text-sm">
                              &ldquo;{fc.theme}&rdquo;
                            </p>
                          )}

                          <dl className="mt-3.5 space-y-1.5 text-xs text-[#CBD5E1] sm:text-sm">
                            <div className="flex items-center gap-2">
                              <Calendar className="h-3.5 w-3.5 shrink-0 text-[#D4B77C]" />
                              <span>
                                {fc.dateLabel} · {fc.freeTimeLabel || fc.durationLabel}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Video className="h-3.5 w-3.5 shrink-0 text-[#D4B77C]" />
                              <span>{fc.location}</span>
                            </div>
                            {fc.regionLabel?.trim() && (
                              <div className="flex items-center gap-2">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#D4B77C]" />
                                <span>{fc.regionLabel}</span>
                              </div>
                            )}
                          </dl>

                          {hasBonus && (
                            <div className="mt-3.5 inline-flex items-center gap-1.5 rounded-lg border border-[#D4B77C]/30 bg-[#D4B77C]/10 px-3 py-1.5 text-[11px] font-semibold text-[#F5E3B8]">
                              <Gift className="h-3.5 w-3.5 text-[#D4B77C]" />
                              <span>Bonus E-book Gratis untuk Peserta</span>
                            </div>
                          )}
                        </div>

                        <div className="mt-5">
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/kelas-gratis/${encodeURIComponent(fc.slug || fc.id)}`)
                            }
                            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#D4B77C]/50 bg-[#D4B77C]/12 px-4 text-xs font-bold text-[#F5E3B8] transition-colors hover:bg-[#D4B77C] hover:text-[#0B192E] sm:text-sm"
                          >
                            <span>Lihat Detail Kelas</span>
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Multi-Event Catalog (shown when >1 event or via /pelatihan route) */}
            {(programs.length > 1 || initialSection === 'pelatihan') && (
              <div id="katalog-pelatihan" className="mt-7 border-t border-slate-800 pt-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#22D3EE]">
                      Katalog Event &amp; Pelatihan SAKITA ({programs.length} Program)
                    </p>
                    <h3 className="mt-1 font-display text-xl font-bold text-[#F8FAFC] sm:text-2xl">
                      Program &amp; Jadwal Pelatihan Tersedia
                    </h3>
                  </div>

                  {programs.length > 1 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          ['all', 'Semua'],
                          ['open', 'Dibuka'],
                          ['upcoming', 'Segera Dibuka'],
                          ['offline', 'Tatap Muka'],
                          ['online', 'Online / Hybrid'],
                        ] as const
                      ).map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setEventFilter(key)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                            eventFilter === key
                              ? 'border-[#22D3EE] bg-[#22D3EE]/12 text-[#22D3EE]'
                              : 'border-slate-800 bg-[#080F1D]/80 text-slate-300 hover:border-slate-700 hover:text-white'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {filteredCatalogPrograms.map((prog) => {
                    const isSelected = prog.id === activeProgram.id;
                    const progFull =
                      computeRemainingSeats(prog.quota, prog.confirmedCount, prog.reservedCount) <= 0;
                    const progUpcoming = prog.status === 'upcoming';
                    const progClosed = prog.status !== 'open';
                    const progPricing = resolveProgramPackagePricings(
                      getProgramPackages(prog),
                      prog,
                      serverNowMs,
                    );
                    const progStartPrice = progPricing.lowestEffectivePrice;
                    const mentorNames = (prog.mentorIds || [])
                      .map((id) => trainers.find((t) => t.id === id)?.fullName)
                      .filter(Boolean) as string[];

                    return (
                      <article
                        key={prog.id}
                        className={`flex flex-col justify-between rounded-2xl border p-4 transition-colors sm:p-5 ${
                          isSelected
                            ? 'border-[#D4AF37]/60 bg-[#0F172A]'
                            : 'border-slate-800 bg-[#080F1D]/85 hover:border-slate-700'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="truncate font-mono text-[#22D3EE]">
                              {[prog.batchLabel, prog.format ? getProgramFormatLabel(prog.format) : '']
                                .filter(Boolean)
                                .join(' · ')}
                            </span>
                            <span
                              className={`shrink-0 font-semibold ${
                                progUpcoming
                                  ? 'text-[#22D3EE]'
                                  : progClosed || progFull
                                    ? 'text-amber-400'
                                    : 'text-[#10B981]'
                              }`}
                            >
                              {progUpcoming
                                ? getProgramStatusLabel('upcoming')
                                : progClosed
                                  ? getProgramStatusLabel(prog.status)
                                  : progFull
                                    ? 'Daftar Tunggu'
                                    : getProgramStatusLabel('open')}
                            </span>
                          </div>
                          <h4 className="mt-2 font-display text-base font-bold leading-snug text-[#F8FAFC]">
                            {prog.name}
                          </h4>
                          {prog.category && (
                            <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                              {prog.category}
                              {prog.eventType ? ` · ${prog.eventType}` : ''}
                            </p>
                          )}
                          <p className="mt-2 text-xs text-[#CBD5E1]">
                            {prog.dateLabel} · {prog.location}
                          </p>
                          {mentorNames.length > 0 && (
                            <p className="mt-1 truncate text-[11px] text-slate-400">
                              Mentor: {mentorNames.join(', ')}
                            </p>
                          )}
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <p className="font-mono text-sm font-bold text-[#EBD077] tabular-nums">
                              {progStartPrice === 0
                                ? 'Gratis'
                                : formatRupiah(progStartPrice)}
                            </p>
                            {progPricing.hasAnyActivePromo && (
                              <span className="rounded border border-[#D4AF37]/40 bg-[#D4AF37]/12 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#EBD077]">
                                Early Bird
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="mt-4 flex items-center gap-2 border-t border-slate-800/80 pt-3">
                          <button
                            type="button"
                            onClick={() => selectProgram(prog, true)}
                            className={`inline-flex h-9 flex-1 items-center justify-center rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                              isSelected
                                ? 'border-[#D4AF37]/60 bg-[#D4AF37]/10 text-[#EBD077]'
                                : 'border-slate-700 bg-[#0F172A] text-[#F8FAFC] hover:border-slate-500'
                            }`}
                          >
                            {isSelected ? 'Sedang Dibuka' : 'Lihat Detail'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleCopyProgramLink(prog)}
                            aria-label={`Salin link ${prog.name}`}
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-[#0F172A] text-slate-300 transition-colors hover:border-[#22D3EE] hover:text-[#22D3EE]"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={progClosed}
                            onClick={() => goToRegister(prog.id)}
                            className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg bg-[#22D3EE] px-3 text-xs font-bold text-[#080F1D] hover:bg-[#22D3EE]/90 disabled:opacity-50 whitespace-nowrap"
                          >
                            <span>
                              {progUpcoming ? 'Segera' : progClosed ? 'Ditutup' : 'Daftar'}
                            </span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
                {filteredCatalogPrograms.length === 0 && (
                  <p className="mt-4 rounded-xl border border-slate-800 bg-[#080F1D]/60 p-4 text-center text-xs text-slate-400">
                    Belum ada event pada kategori filter ini. Pilih “Semua” untuk melihat seluruh jadwal pelatihan.
                  </p>
                )}
              </div>
            )}
          </div>
        </section>

        {/* ===================================================================
            03. MASALAH & SOLUSI (Compact 2-Column)
           =================================================================== */}
        <section id="tentang" className="border-b border-slate-800/80 py-8 sm:py-10 lg:py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
              {/* Left: 7 Relatable Problems */}
              <div className="rounded-2xl border border-slate-800 bg-[#0F172A]/75 p-5 sm:p-6 lg:col-span-7">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#22D3EE]">
                  Tantangan di Era Digital
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl [text-wrap:balance]">
                  Berapa Banyak Ide yang Belum Kamu Wujudkan?
                </h2>
                <ul className="mt-4 space-y-2.5">
                  {V4_PROBLEMS.map((problem, idx) => (
                    <li
                      key={problem}
                      className="flex items-start gap-2.5 text-xs leading-relaxed text-[#CBD5E1] sm:text-sm"
                    >
                      <span className="mt-0.5 font-mono text-[11px] font-semibold text-[#D4AF37] tabular-nums">
                        0{idx + 1}
                      </span>
                      <span>{problem}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Right: SAKITA Solution */}
              <div className="flex flex-col justify-between rounded-2xl border border-[#D4AF37]/30 bg-gradient-to-br from-[#121D35] via-[#0F172A] to-[#080F1D] p-5 sm:p-6 lg:col-span-5">
                <div>
                  <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#EBD077]">
                    Solusi SAKITA
                  </p>
                  <h3 className="mt-2.5 font-display text-xl font-bold leading-snug text-[#F8FAFC] sm:text-2xl [text-wrap:balance]">
                    AI membuka cara baru untuk membangun produk digital.
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
                    Di SAKITA, kamu belajar bagaimana mengubah kebutuhan dan ide menjadi aplikasi
                    yang dapat dicoba, dikembangkan, dan dipublikasikan — cukup dengan alur kerja AI
                    yang terstruktur, tanpa harus menjadi programmer terlebih dahulu.
                  </p>
                  <p className="mt-3 text-xs leading-relaxed text-[#94A3B8]">
                    Kamu tidak lagi hanya menunggu orang lain membangun solusi untukmu. Kamu sendiri
                    yang memegang kendali atas ide, tampilan, dan pengembangan produk digitalmu.
                  </p>
                </div>

                <div className="mt-6 border-t border-slate-800/80 pt-4">
                  <p className="font-mono text-[11px] font-semibold text-[#EBD077]">
                    Belajar. Berkarya. Menghasilkan.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => goToRegister()}
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#22D3EE] px-4 text-xs font-bold text-[#080F1D] transition-colors hover:bg-[#22D3EE]/90"
                    >
                      <span>Mulai Belajar di SAKITA</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <a
                      href="#demo-aplikasi"
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#080F1D]/80 px-3.5 text-xs font-semibold text-[#E2E8F0] transition-colors hover:border-[#22D3EE] hover:text-[#22D3EE]"
                    >
                      <span>Lihat Hasil Nyata</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            04. TARGET PESERTA (6 Inclusive Sectors + Beginner Reassurance)
           =================================================================== */}
        <section
          id="target-peserta"
          className="border-b border-slate-800/80 bg-[#0F172A]/35 py-8 sm:py-10 lg:py-12"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#22D3EE]">
                Terbuka untuk Semua Kalangan
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl lg:text-4xl [text-wrap:balance]">
                Pelatihan Ini untuk Siapa?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
                Apa pun profesimu, keterampilan AI dapat membuka kemungkinan baru.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {V4_TARGET_AUDIENCE.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.role}
                    className="flex items-start gap-3.5 rounded-2xl border border-slate-800/90 bg-[#0F172A]/85 p-4 transition-colors hover:border-[#D4AF37]/40 sm:p-5"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700/80 bg-[#080F1D] text-[#EBD077]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#22D3EE]">
                        Sektor {item.code}
                      </p>
                      <h3 className="mt-0.5 font-display text-sm font-bold text-[#F8FAFC] sm:text-base">
                        {item.role}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#94A3B8] sm:text-[13px]">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Beginner Reassurance Strip */}
            <div className="mt-5 grid grid-cols-1 gap-2.5 rounded-2xl border border-[#10B981]/30 bg-[#080F1D]/85 p-4 sm:grid-cols-3">
              {[
                'Tidak harus berlatar belakang IT.',
                'Tidak harus memiliki pengalaman coding.',
                'Pelatihan dirancang untuk pemula yang ingin belajar dari dasar.',
              ].map((msg) => (
                <div key={msg} className="flex items-center gap-2.5 text-xs font-medium text-[#E2E8F0] sm:text-[13px]">
                  <Check className="h-4 w-4 shrink-0 text-[#10B981]" />
                  <span>{msg}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ===================================================================
            05. MANFAAT PELATIHAN (13 Benefits + Honest Disclaimer)
           =================================================================== */}
        <section id="manfaat" className="border-b border-slate-800/80 bg-[#080F1D] py-8 sm:py-10 lg:py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#EBD077]">
                Manfaat &amp; Nilai Pelatihan
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl lg:text-4xl [text-wrap:balance]">
                Satu Keterampilan, Banyak Peluang.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
                Bekal praktis yang bisa langsung kamu terapkan untuk kebutuhan pribadi, lembaga,
                bisnis, maupun pengembangan karier dan karya digital.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
              {V4_BENEFIT_PILLARS.map((pillar) => (
                <div
                  key={pillar.label}
                  className="rounded-2xl border border-slate-800 bg-[#0F172A]/80 p-5"
                >
                  <p
                    className={`font-mono text-xs font-bold uppercase tracking-wider ${
                      pillar.accent === 'gold'
                        ? 'text-[#EBD077]'
                        : pillar.accent === 'emerald'
                          ? 'text-[#34D399]'
                          : 'text-[#22D3EE]'
                    }`}
                  >
                    {pillar.label}
                  </p>
                  <ul className="mt-3.5 space-y-2.5">
                    {pillar.items.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-xs leading-relaxed text-[#CBD5E1] sm:text-[13px]"
                      >
                        <Check
                          className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                            pillar.accent === 'gold'
                              ? 'text-[#EBD077]'
                              : pillar.accent === 'emerald'
                                ? 'text-[#10B981]'
                                : 'text-[#22D3EE]'
                          }`}
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Honest & Transparent Disclaimer */}
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-slate-800 bg-[#0F172A]/60 p-4 text-xs leading-relaxed text-[#94A3B8]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
              <p>
                <strong className="text-[#E2E8F0]">Catatan Transparansi:</strong> SAKITA membekali
                peserta dengan keterampilan praktis dan wawasan bisnis digital — bukan janji
                penghasilan pasti. Hasil setiap peserta bergantung pada praktik, konsistensi, dan
                eksekusi masing-masing. Untuk publikasi aplikasi skala produksi, biaya layanan
                operasional pihak ketiga seperti domain, hosting, database, atau kuota layanan AI
                mungkin berlaku sesuai kebutuhan.
              </p>
            </div>
          </div>
        </section>

        {/* ===================================================================
            06. KURIKULUM 10 TARGET PROYEK DIGITAL
           =================================================================== */}
        <section
          id="materi"
          className="border-b border-slate-800/80 bg-[#0F172A]/30 py-8 sm:py-10 lg:py-12"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#22D3EE]">
                Kurikulum Praktis Lintas Sektor
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl lg:text-4xl [text-wrap:balance]">
                {moduleCount} Proyek Digital, Ribuan Peluang Inovasi
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
                Pelajari cara membuat aplikasi, website, dan landing page untuk kebutuhan pribadi,
                pendidikan, pekerjaan, bisnis, dan pemerintahan.
              </p>
            </div>

            {projects.length > 0 && (
              <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
                {projects.map((proj) => (
                  <article
                    key={`${proj.number}-${proj.title}`}
                    className="flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#080F1D]/85 p-4 transition-colors hover:border-[#22D3EE]/45"
                  >
                    <div>
                      <span className="font-mono text-[11px] font-bold text-[#EBD077] tabular-nums">
                        PROYEK {proj.number}
                      </span>
                      <h3 className="mt-1.5 font-display text-sm font-bold leading-snug text-[#F8FAFC]">
                        {proj.title}
                      </h3>
                      {proj.description && (
                        <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">
                          {proj.description}
                        </p>
                      )}
                    </div>
                    {proj.benefit && (
                      <p className="mt-3 border-t border-slate-800/80 pt-2.5 text-[11px] leading-relaxed text-[#CBD5E1]">
                        {proj.benefit}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}

            {/* Honest Scope Explanation for 10 Target Projects */}
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#D4AF37]/25 bg-[#121C32]/80 p-4 text-xs leading-relaxed text-[#E2E8F0]">
              <Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-[#EBD077]" />
              <p>
                <strong className="text-[#EBD077]">Target Praktik &amp; Eksplorasi Proyek:</strong>{' '}
                Ke-{moduleCount} proyek di atas merupakan target praktik dan eksplorasi studi kasus
                selama 3 hari pelatihan (bukan klaim seluruh sistem berskala kompleks akan selesai
                100% dalam 3 hari). Fokus utama SAKITA adalah memastikan kamu menguasai alur kerja,
                pola perancangan, dan cara mempublikasikan proyek agar mampu menyempurnakan dan
                mengembangkannya secara mandiri setelah pelatihan.
              </p>
            </div>
          </div>
        </section>

        {/* ===================================================================
            07. GALERI APLIKASI DEMO SAKITA (Smart Auto Preview Gallery — 6 Demos)
           =================================================================== */}
        <DemoAppGallerySection demoApps={demoApps} onModalChange={setGalleryModalOpen} />

        {/* ===================================================================
            08. TIM MENTOR SAKITA (Ahmad Mahbubi + Faceless Bunda Yasir)
           =================================================================== */}
        <TrainerProfileSection
          trainers={activeEventTrainers}
          activeProgram={activeProgram}
          moduleCount={moduleCount}
          onRegister={() => goToRegister()}
          onModalChange={setTrainerModalOpen}
        />

        {showMentorSection && trainers.length === 0 && (
          <section className="border-b border-slate-800/80 py-8 sm:py-10">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <p className="font-mono text-xs font-semibold text-[#22D3EE]">Profil Mentor</p>
              <div className="mt-4 grid grid-cols-1 items-center gap-6 rounded-2xl border border-slate-800 bg-[#0F172A] p-5 lg:grid-cols-12">
                <div className="lg:col-span-3">
                  {settings.mentor.photoUrl ? (
                    <ResolvedAssetImage
                      src={settings.mentor.photoUrl}
                      alt={settings.mentor.name}
                      className="aspect-square w-full rounded-xl border border-slate-800 object-cover"
                    />
                  ) : (
                    <div className="flex aspect-square w-full flex-col items-center justify-center rounded-xl border border-slate-800 bg-[#080F1D] text-[#94A3B8]">
                      <UserCheck className="h-8 w-8 text-[#22D3EE]/60" />
                    </div>
                  )}
                </div>
                <div className="lg:col-span-9">
                  <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">
                    {settings.mentor.name}
                  </h2>
                  {settings.mentor.role && (
                    <p className="mt-1 text-sm font-medium text-[#22D3EE]">{settings.mentor.role}</p>
                  )}
                  {settings.mentor.bio && (
                    <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8] whitespace-pre-line">
                      {settings.mentor.bio}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ===================================================================
            09. JADWAL PELATIHAN 3 HARI & SESI HARIAN (08.00–17.00 WIB)
           =================================================================== */}
        <section id="jadwal" className="border-b border-slate-800/80 bg-[#080F1D] py-8 sm:py-10 lg:py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#22D3EE]">
                  Jadwal Pelaksanaan Resmi · {activeProgram.dateLabel}
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl lg:text-4xl [text-wrap:balance]">
                  Alur Pelatihan {activeProgram.durationLabel}
                </h2>
                <p className="mt-2 text-sm text-[#CBD5E1]">
                  Dirancang padat, terstruktur, dan fokus praktik siang hari agar peserta tetap
                  segar dan optimal selama 3 hari penuh.
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Left: 3-Day Curriculum Tabs */}
              <div className="lg:col-span-7">
                {dayTabs.length > 0 && activeDay && (
                  <>
                    <div
                      role="tablist"
                      aria-label="Alur Jadwal Pelatihan 3 Hari"
                      className="flex gap-2 overflow-x-auto pb-1 no-scrollbar"
                    >
                      {dayTabs.map((tab, idx) => {
                        const isActive = idx === activeDayTab;
                        return (
                          <button
                            key={`${tab.dayLabel}-${idx}`}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            onClick={() => setActiveDayTab(idx)}
                            className={`flex flex-1 min-w-[140px] flex-col items-start rounded-xl border px-4 py-2.5 text-left transition-all ${
                              isActive
                                ? 'border-[#D4AF37] bg-[#D4AF37]/12 text-[#F8FAFC]'
                                : 'border-slate-800 bg-[#0F172A]/75 text-[#94A3B8] hover:border-slate-700 hover:text-[#E2E8F0]'
                            }`}
                          >
                            <span
                              className={`font-display text-sm font-bold ${
                                isActive ? 'text-[#EBD077]' : 'text-[#F8FAFC]'
                              }`}
                            >
                              {tab.dayLabel}
                            </span>
                            <span className="text-[11px] opacity-90">{tab.dateNote}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div
                      role="tabpanel"
                      className="mt-3.5 rounded-2xl border border-slate-800 bg-[#0F172A]/80 p-5 sm:p-6"
                    >
                      <span className="font-mono text-xs font-semibold text-[#22D3EE]">
                        {activeDay.dayLabel} · {activeDay.dateNote}
                      </span>
                      <h3 className="mt-1 font-display text-lg font-bold text-[#F8FAFC] sm:text-xl">
                        {activeDay.focusTitle}
                      </h3>
                      {activeDay.summary && (
                        <p className="mt-2.5 text-sm leading-relaxed text-[#CBD5E1]">
                          {activeDay.summary}
                        </p>
                      )}
                      {activeDay.highlights.length > 0 && (
                        <ul className="mt-4 space-y-2 border-t border-slate-800/80 pt-4">
                          {activeDay.highlights.map((hl) => (
                            <li
                              key={hl}
                              className="flex items-start gap-2.5 text-xs text-[#CBD5E1] sm:text-sm"
                            >
                              <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                              <span>{hl}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Right: Daily Session Timetable (08.00–17.00 WIB, Friday Shalat Jumat aware) */}
              <div className="rounded-2xl border border-slate-800 bg-[#0F172A]/80 p-5 sm:p-6 lg:col-span-5">
                <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div>
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#EBD077]">
                      {isActiveDayFriday ? 'Jadwal Sesi Khusus Hari Jumat' : 'Jadwal Sesi Harian'}
                    </p>
                    <h3 className="mt-0.5 font-display text-base font-bold text-[#F8FAFC]">
                      08.00 – 17.00 WIB {isActiveDayFriday ? '(Penyesuaian Shalat Jumat)' : 'Setiap Hari'}
                    </h3>
                  </div>
                  <Clock className="h-5 w-5 text-[#22D3EE]" />
                </div>

                <ol className="mt-3.5 space-y-2">
                  {activeDailyTimetable.map((slot) => (
                    <li
                      key={slot.time}
                      className="flex items-start justify-between gap-3 rounded-xl border border-slate-800/80 bg-[#080F1D]/80 px-3.5 py-2.5 text-xs"
                    >
                      <span className="shrink-0 font-mono font-semibold text-[#22D3EE] tabular-nums">
                        {slot.time}
                      </span>
                      <span className="text-right font-medium text-[#E2E8F0]">{slot.title}</span>
                    </li>
                  ))}
                </ol>

                {activeProgram.fridayBreakNote && (
                  <p className="mt-3.5 rounded-xl border border-[#D4AF37]/30 bg-[#080F1D]/85 px-3.5 py-2.5 text-[11px] leading-relaxed text-[#EBD077]">
                    {activeProgram.fridayBreakNote}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            10. LOKASI & FASILITAS (Hotel Grand Makmur Jambi)
           =================================================================== */}
        <section className="border-b border-slate-800/80 bg-[#0F172A]/30 py-8 sm:py-10 lg:py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
              {/* Left: Venue, Facilities Checklist & Event Countdown */}
              <div className="lg:col-span-5">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#22D3EE]">
                  Lokasi &amp; Fasilitas Pelatihan
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl [text-wrap:balance]">
                  {activeProgram.location}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
                  Pelaksanaan {getProgramFormatLabel(activeProgram.format).toLowerCase()} (
                  {activeProgram.durationLabel}) yang nyaman dan eksklusif untuk maksimal{' '}
                  {activeProgram.quota} peserta.
                </p>

                <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                  {venueFacilities.slice(0, 6).map((fac) => (
                    <li
                      key={fac}
                      className="flex items-start gap-2 text-xs text-[#E2E8F0] sm:text-[13px]"
                    >
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                      <span>{fac}</span>
                    </li>
                  ))}
                </ul>

                {isNonLodgingBootcamp && (
                  <p className="mt-3.5 rounded-xl border border-slate-800 bg-[#080F1D]/85 px-3.5 py-2.5 text-xs text-[#CBD5E1]">
                    <strong className="text-[#EBD077]">Catatan Penginapan:</strong> Biaya pelatihan
                    tidak termasuk penginapan. Peserta dari luar kota bebas memilih akomodasi
                    sesuai kebutuhan.
                  </p>
                )}

                <div className="mt-4">
                  <CountdownTimer
                    targetIso={activeProgram.startDateIso || '2026-12-28T08:00:00+07:00'}
                    nowMs={serverNowMs}
                  />
                </div>

                {showHotelGallery && (
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => setFacilitiesModalOpen(true)}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#0F172A] px-4 text-xs font-semibold text-[#F8FAFC] transition-colors hover:border-[#22D3EE] hover:text-[#22D3EE] sm:text-sm"
                    >
                      <Building2 className="h-4 w-4 text-[#22D3EE]" />
                      <span>Lihat Semua Fasilitas &amp; Galeri Hotel</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Right: Real Venue Photo Carousel */}
              <div className="lg:col-span-7">
                <div className="rounded-2xl border border-slate-800 bg-[#0F172A]/85 p-3.5 sm:p-4">
                  {activeHotelPhoto ? (
                    <>
                      <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-[#080F1D]">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewPhoto({
                              url: activeHotelPhoto.url,
                              caption: activeHotelPhoto.caption || `Foto ${activeProgram.location}`,
                            })
                          }
                          aria-label={`Perbesar ${activeHotelPhoto.caption || activeProgram.location}`}
                          className="group block w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
                        >
                          <ResolvedAssetImage
                            src={activeHotelPhoto.url}
                            alt={activeHotelPhoto.caption || `Foto ${activeProgram.location}`}
                            className="aspect-[16/10] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                          />
                        </button>

                        {hotelGallery.length > 1 && (
                          <>
                            <button
                              type="button"
                              aria-label="Foto hotel sebelumnya"
                              onClick={() =>
                                setActiveHotelIdx(
                                  (prev) => (prev - 1 + hotelGallery.length) % hotelGallery.length,
                                )
                              }
                              className="absolute left-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-700/80 bg-[#080F1D]/80 text-white backdrop-blur-sm transition-colors hover:border-[#22D3EE] hover:text-[#22D3EE]"
                            >
                              <ChevronLeft className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              aria-label="Foto hotel berikutnya"
                              onClick={() =>
                                setActiveHotelIdx((prev) => (prev + 1) % hotelGallery.length)
                              }
                              className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-700/80 bg-[#080F1D]/80 text-white backdrop-blur-sm transition-colors hover:border-[#22D3EE] hover:text-[#22D3EE]"
                            >
                              <ChevronRight className="h-4 w-4" />
                            </button>
                          </>
                        )}

                        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-[#080F1D]/90 via-[#080F1D]/45 to-transparent px-4 py-3">
                          <span className="truncate text-xs font-medium text-[#F8FAFC]">
                            {activeHotelPhoto.caption || activeProgram.location}
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-slate-300 tabular-nums">
                            {safeHotelIdx + 1}/{hotelGallery.length}
                          </span>
                        </div>
                      </div>

                      {hotelGallery.length > 1 && (
                        <div className="mt-3 flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1 no-scrollbar">
                          {hotelGallery.map((photo, idx) => (
                            <button
                              key={`${photo.url}-${idx}`}
                              type="button"
                              onClick={() => setActiveHotelIdx(idx)}
                              aria-label={`Pilih foto ${idx + 1}`}
                              className={`relative h-14 w-20 shrink-0 snap-start overflow-hidden rounded-lg border transition-all sm:h-16 sm:w-24 ${
                                idx === safeHotelIdx
                                  ? 'border-[#22D3EE] ring-1 ring-[#22D3EE]'
                                  : 'border-slate-800 opacity-65 hover:opacity-100'
                              }`}
                            >
                              <ResolvedAssetImage
                                src={photo.url}
                                alt={photo.caption || `Foto lokasi ${idx + 1}`}
                                className="h-full w-full object-cover"
                              />
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex aspect-[16/10] flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-[#080F1D]/70 p-6 text-center">
                      <ImageIcon className="h-7 w-7 text-slate-600" />
                      <p className="mt-2 text-xs font-medium text-[#94A3B8]">
                        Dokumentasi lokasi {activeProgram.location} dikelola oleh admin SAKITA
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            11. PRICING CARD PREMIUM (Single Card Jambi V4.0 + Multi-Event Ready)
           =================================================================== */}
        <section id="fasilitas" className="border-b border-slate-800/80 bg-[#080F1D] py-8 sm:py-10 lg:py-12">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center">
              {hasActiveEarlyBird ? (
                <>
                  <div className="inline-flex items-center gap-2 rounded-md border border-[#D4AF37]/50 bg-[#D4AF37]/12 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#EBD077]">
                    {promoConfig.name || 'EARLY BIRD SPECIAL'}
                  </div>
                  <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl lg:text-4xl [text-wrap:balance]">
                    Investasi Keterampilan Masa Depan
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#E2E8F0] sm:text-base [text-wrap:balance]">
                    {promoConfig.description ||
                      `Nikmati harga Early Bird ${formatRupiah(startingPrice)}${
                        promoDeadlineLabel ? ` hanya hingga ${promoDeadlineLabel}` : ''
                      }.`}
                  </p>
                  {promoConfig.normalPriceNotice && (
                    <p className="mt-1.5 text-xs font-semibold text-[#EBD077] sm:text-sm">
                      {promoConfig.normalPriceNotice}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#22D3EE]">
                    Biaya Pelatihan Resmi
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl lg:text-4xl [text-wrap:balance]">
                    Investasi Keterampilan Masa Depan
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#E2E8F0] sm:text-base [text-wrap:balance]">
                    {startingPrice === 0
                      ? `Ikuti ${activeProgram.name} bersama mentor praktisi AI SAKITA.`
                      : `Dengan investasi ${formatRupiah(startingPrice)}, kamu dibimbing langsung praktik membangun aplikasi, website, dan landing page menggunakan AI.`}
                  </p>
                </>
              )}
            </div>

            {/* Server-Synced Early Bird Countdown Bar */}
            {hasActiveEarlyBird && promoConfig.showCountdown && activePromo.cutoffIso && (
              <div className="mx-auto mt-5 max-w-xl">
                <CountdownTimer
                  targetIso={activePromo.cutoffIso}
                  nowMs={serverNowMs}
                  variant="promo"
                  hideWhenExpired
                  title={
                    promoDeadlineLabel
                      ? `Promo Early Bird Berakhir · ${promoDeadlineLabel} Pukul 23.59`
                      : 'Hitung Mundur Promo Early Bird'
                  }
                  timezoneLabel={promoTimezoneLabel}
                />
              </div>
            )}

            {/* Single Premium Card (Jambi V4.0) or Multi-Package Grid */}
            <div
              className={`mt-6 grid grid-cols-1 gap-5 ${
                pricingSummary.packages.length === 1
                  ? 'mx-auto max-w-2xl'
                  : pricingSummary.packages.length === 2
                    ? 'lg:grid-cols-2 lg:items-start'
                    : 'lg:grid-cols-3 lg:items-start'
              }`}
            >
              {pricingSummary.packages.map((item) => {
                const pkg = item.packageOption;
                const isSingleCard = pricingSummary.packages.length === 1;
                const isGold = pkg.accent === 'gold' || isSingleCard;
                const isExpanded = isSingleCard ? true : Boolean(expandedPackages[pkg.code]);
                const facilitiesList = pkg.confirmedFacilities?.length
                  ? pkg.confirmedFacilities
                  : venueFacilities;
                const showCardStrikethrough =
                  item.isPromoActive &&
                  promoConfig.showStrikethrough &&
                  item.normalPrice > item.effectivePrice;
                const showCardSavings =
                  item.isPromoActive && promoConfig.showSavings && item.savings > 0;

                return (
                  <article
                    key={pkg.code}
                    className={`flex flex-col rounded-2xl border p-6 transition-all sm:p-7 ${
                      isGold
                        ? 'border-[#D4AF37]/50 bg-gradient-to-b from-[#131D34] via-[#0F172A] to-[#080F1D] shadow-[0_24px_60px_-28px_rgba(212,175,55,0.28)]'
                        : 'border-[#22D3EE]/40 bg-gradient-to-b from-[#0F172A] to-[#080F1D] shadow-[0_20px_50px_-28px_rgba(34,211,238,0.2)]'
                    }`}
                  >
                    {/* Header */}
                    <div className="flex flex-wrap items-start justify-between gap-2.5">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p
                            className={`font-mono text-xs font-bold uppercase tracking-[0.14em] ${
                              isGold ? 'text-[#EBD077]' : 'text-[#22D3EE]'
                            }`}
                          >
                            {pkg.name}
                          </p>
                          {item.isPromoActive && (
                            <span className="rounded border border-[#D4AF37]/45 bg-[#D4AF37]/12 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#EBD077]">
                              Early Bird
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs font-medium text-[#CBD5E1] sm:text-sm">
                          {activeProgram.dateLabel} · {activeProgram.durationLabel} ·{' '}
                          {activeProgram.location}
                        </p>
                      </div>

                      {showCardSavings && (
                        <span className="inline-flex items-center rounded-md border border-[#10B981]/45 bg-[#10B981]/12 px-2.5 py-1 font-mono text-xs font-bold text-[#34D399] tabular-nums">
                          Hemat {formatRupiah(item.savings)}
                          {item.savingsPercentage > 0 ? ` (${item.savingsPercentage}%)` : ''}
                        </span>
                      )}
                    </div>

                    {/* Dynamic Price Display */}
                    <div className="mt-4 border-b border-slate-800/90 pb-5">
                      {showCardStrikethrough && (
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                          <span>Harga Normal</span>
                          <span className="font-mono font-semibold text-slate-400 line-through tabular-nums">
                            {formatRupiah(item.normalPrice)}
                          </span>
                        </div>
                      )}
                      <div className="mt-1 flex items-baseline gap-2">
                        <span
                          className={`font-mono text-3xl font-bold tracking-tight tabular-nums sm:text-5xl ${
                            item.isPromoActive ? 'text-[#EBD077]' : 'text-[#F8FAFC]'
                          }`}
                        >
                          {item.effectivePrice === 0 ? 'Gratis' : formatRupiah(item.effectivePrice)}
                        </span>
                        <span className="text-xs text-[#94A3B8]">/ peserta</span>
                      </div>
                      {item.isPromoActive && promoDeadlineLabel && (
                        <p className="mt-1.5 text-xs font-medium text-[#CBD5E1]">
                          Promo berlaku hingga <strong className="text-[#EBD077]">{promoDeadlineLabel} pukul 23.59 {promoTimezoneLabel}</strong>.{' '}
                          {promoConfig.normalPriceNotice}
                        </p>
                      )}
                    </div>

                    {/* Clear Lodging Notice */}
                    <p className="mt-4 rounded-xl border border-slate-700/80 bg-[#080F1D]/85 px-3.5 py-2.5 text-xs leading-relaxed text-[#CBD5E1]">
                      <strong className="text-[#EBD077]">Keterangan: </strong>
                      {pkg.lodgingDetailLabel ||
                        (pkg.includesLodging
                          ? 'Termasuk penginapan sesuai ketentuan program.'
                          : 'Biaya pelatihan tidak termasuk penginapan.')}
                    </p>

                    {/* Facilities List (Always visible on single-card Jambi; collapsible on multi-package events) */}
                    {isSingleCard ? (
                      <div className="mt-4">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                          Fasilitas Pelatihan yang Termasuk
                        </p>
                        <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {facilitiesList.map((fac) => (
                            <li
                              key={fac}
                              className="flex items-start gap-2 text-xs text-[#E2E8F0] sm:text-[13px]"
                            >
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                              <span>{fac}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => togglePackageDetails(pkg.code)}
                          aria-expanded={isExpanded}
                          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-[#080F1D]/60 py-2 text-xs font-semibold text-[#CBD5E1] transition-colors hover:border-slate-700 hover:text-[#F8FAFC]"
                        >
                          <span>
                            {isExpanded ? 'Tutup Rincian Fasilitas' : 'Lihat Rincian Fasilitas'}
                          </span>
                          <ChevronDown
                            className={`h-3.5 w-3.5 transition-transform duration-200 ${
                              isExpanded ? 'rotate-180 text-[#22D3EE]' : ''
                            }`}
                          />
                        </button>
                        <AnimatePresence initial={false}>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              className="overflow-hidden"
                            >
                              <ul className="mt-3 space-y-2 border-t border-slate-800/80 pt-3">
                                {facilitiesList.map((fac) => (
                                  <li
                                    key={fac}
                                    className="flex items-start gap-2 text-xs text-[#CBD5E1]"
                                  >
                                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                                    <span>{fac}</span>
                                  </li>
                                ))}
                              </ul>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </>
                    )}

                    {/* Primary CTA */}
                    <div className="mt-6">
                      <button
                        type="button"
                        disabled={isProgramClosed}
                        onClick={() => goToRegister(undefined, pkg.code)}
                        className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                          isGold
                            ? 'bg-gradient-to-r from-[#D4AF37] to-[#E5C55C] text-[#080F1D] hover:brightness-105'
                            : 'bg-[#22D3EE] text-[#080F1D] hover:bg-[#22D3EE]/90'
                        }`}
                      >
                        <span>
                          {isSingleCard
                            ? pricingPrimaryCtaLabel
                            : isProgramUpcoming
                              ? 'Segera Dibuka'
                              : isProgramClosed
                                ? 'Pendaftaran Ditutup'
                                : isProgramFull
                                  ? `${pkg.ctaLabel} (Daftar Tunggu)`
                                  : item.isPromoActive
                                    ? `Daftar ${pkg.name} (Promo)`
                                    : pkg.ctaLabel}
                        </span>
                        {!isProgramClosed && <ArrowRight className="h-4 w-4" />}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Clear Early Bird Terms Notice */}
            {hasActiveEarlyBird && promoConfig.termsNotice && (
              <div className="mx-auto mt-4 max-w-3xl rounded-xl border border-[#D4AF37]/30 bg-[#131C31]/80 px-4 py-3 text-center text-xs leading-relaxed text-[#F5E6B3] sm:text-[13px]">
                <strong className="font-semibold text-[#EBD077]">Ketentuan Promo Early Bird: </strong>
                {promoConfig.termsNotice}
              </div>
            )}

            {/* Trust, Quota & Registration Flow Strip */}
            <div className="mt-5 rounded-2xl border border-slate-800 bg-[#0F172A]/80 p-4 sm:p-5">
              <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                <div>
                  <p className="font-display text-sm font-semibold text-[#F8FAFC] sm:text-base">
                    “Belajar. Berkarya. Menghasilkan. — Satu Keterampilan, Ribuan Kemungkinan.”
                  </p>
                  <p className="mt-1 text-xs text-[#94A3B8]">
                    Kuota terbatas <strong className="text-[#F8FAFC]">maksimal {activeProgram.quota} peserta</strong>{' '}
                    · Pembayaran melalui transfer bank resmi dan diverifikasi langsung oleh admin SAKITA.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowMechanismDetail((v) => !v)}
                    aria-expanded={showMechanismDetail}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-700 bg-[#080F1D] px-3 text-[11px] font-semibold text-[#CBD5E1] hover:border-[#22D3EE] hover:text-[#22D3EE]"
                  >
                    <span>Alur Resmi</span>
                    <ChevronDown
                      className={`h-3 w-3 transition-transform ${
                        showMechanismDetail ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLegalDialog('privacy')}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-700 bg-[#080F1D] px-3 text-[11px] font-medium text-[#CBD5E1] hover:border-[#22D3EE] hover:text-[#22D3EE]"
                  >
                    <ShieldCheck className="h-3 w-3" />
                    <span>Privasi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLegalDialog('terms')}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-700 bg-[#080F1D] px-3 text-[11px] font-medium text-[#CBD5E1] hover:border-[#22D3EE] hover:text-[#22D3EE]"
                  >
                    <FileCheck2 className="h-3 w-3" />
                    <span>Ketentuan</span>
                  </button>
                </div>
              </div>

              <AnimatePresence initial={false}>
                {showMechanismDetail && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-800 pt-4 md:grid-cols-3">
                      <div className="rounded-xl border border-slate-800 bg-[#080F1D]/80 p-3.5">
                        <p className="font-mono text-[11px] font-semibold text-[#22D3EE]">
                          01 · Isi Formulir Pendaftaran
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                          Lengkapi data diri dan profesimu, lalu dapatkan nomor registrasi resmi
                          beserta tautan status pribadi.
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-[#080F1D]/80 p-3.5">
                        <p className="font-mono text-[11px] font-semibold text-[#22D3EE]">
                          02 · Transfer Bank Langsung
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                          Transfer ke rekening resmi SAKITA sesuai nominal aktif, lalu unggah bukti
                          pembayaran dengan aman.
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-[#080F1D]/80 p-3.5">
                        <p className="font-mono text-[11px] font-semibold text-[#10B981]">
                          03 · Verifikasi Admin &amp; E-Tiket
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                          Setelah status terverifikasi LUNAS, e-tiket kehadiran dan akses Komunitas
                          SAKITA terbuka otomatis.
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </section>

        {/* ===================================================================
            12. FAQ INTERAKTIF (13 V4.0 Questions)
           =================================================================== */}
        <section id="faq" className="border-b border-slate-800/80 bg-[#0F172A]/25 py-8 sm:py-10 lg:py-12">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#22D3EE]">
                Pertanyaan yang Sering Diajukan
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl">
                FAQ Pelatihan SAKITA
              </h2>
            </div>

            <div className="mt-5 divide-y divide-slate-800/90 rounded-2xl border border-slate-800 bg-[#0F172A]/75 sm:mt-6">
              {faqs.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={faq.question}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-white/[0.02]"
                    >
                      <span className="font-display text-sm font-semibold text-[#F8FAFC] sm:text-base">
                        {faq.question}
                      </span>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          isOpen
                            ? 'border-[#D4AF37]/60 bg-[#D4AF37]/10 text-[#EBD077]'
                            : 'border-slate-700 text-[#94A3B8]'
                        }`}
                      >
                        {isOpen ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <div className="px-5 pb-4 text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
                            {faq.answer}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ===================================================================
            13. FINAL CALL TO ACTION + WHATSAPP CONSULTATION
           =================================================================== */}
        <section className="py-8 sm:py-10 lg:py-12">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-[#D4AF37]/30 bg-gradient-to-br from-[#121D35] via-[#0F172A] to-[#080F1D] p-6 text-center sm:p-9">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.15em] text-[#EBD077]">
                Belajar. Berkarya. Menghasilkan.
              </p>
              <h2 className="mx-auto mt-2 max-w-3xl font-display text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl [text-wrap:balance]">
                Dari Pengguna Teknologi Menjadi Pencipta Teknologi.
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#CBD5E1]">
                {activeProgram.name} · {activeProgram.dateLabel} ({activeProgram.durationLabel}) ·{' '}
                {activeProgram.location} ·{' '}
                {startingPrice === 0 ? 'Gratis' : formatRupiah(startingPrice)} · Kuota Terbatas{' '}
                {activeProgram.quota} Peserta.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={isProgramClosed}
                  onClick={() => goToRegister()}
                  className={`inline-flex h-12 items-center justify-center gap-2 rounded-xl px-7 text-sm font-bold text-[#080F1D] transition-all disabled:opacity-50 whitespace-nowrap shrink-0 ${
                    hasActiveEarlyBird && !isProgramClosed && !isProgramFull
                      ? 'bg-gradient-to-r from-[#D4AF37] to-[#E5C55C] hover:brightness-105'
                      : 'bg-[#22D3EE] hover:bg-[#22D3EE]/90'
                  }`}
                >
                  <span>{pricingPrimaryCtaLabel}</span>
                  {!isProgramClosed && <ArrowRight className="h-4 w-4" />}
                </button>
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleTrackWhatsappClick('final_cta_wa')}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#080F1D] px-5 text-sm font-semibold text-[#F8FAFC] transition-colors hover:border-[#10B981]/60 hover:text-[#10B981] whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="h-4 w-4 text-[#10B981]" />
                  <span>Konsultasi via WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* =====================================================================
          FOOTER
         ===================================================================== */}
      <footer className="border-t border-slate-800 bg-[#080F1D] pb-24 pt-8 lg:pb-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <BrandMark
                logoUrl={settings.logoUrl}
                brandName="SEKOLAH AI KITA (SAKITA)"
                variant="dark"
              />
              <p className="mt-2 text-xs text-[#EBD077]">
                Belajar. Berkarya. Menghasilkan. · Dari Pengguna Teknologi Menjadi Pencipta Teknologi.
              </p>
              <p className="mt-1 text-xs text-[#94A3B8]">
                WhatsApp Resmi:{' '}
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleTrackWhatsappClick('footer_wa_number')}
                  className="text-[#CBD5E1] hover:text-[#22D3EE]"
                >
                  {settings.whatsappNumber || '0851-2163-4560'}
                </a>
              </p>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#94A3B8] sm:text-sm">
              <button
                type="button"
                onClick={() => navigate('/tentang')}
                className="transition-colors hover:text-[#F8FAFC]"
              >
                Mengenal SAKITA
              </button>
              <button
                type="button"
                onClick={() => navigate('/pelatihan')}
                className="transition-colors hover:text-[#F8FAFC]"
              >
                Program Pelatihan
              </button>
              <button
                type="button"
                onClick={() => navigate('/kelas-gratis')}
                className="transition-colors hover:text-[#F8FAFC]"
              >
                Kelas Gratis
              </button>
              <button
                type="button"
                onClick={() => navigate('/galeri')}
                className="transition-colors hover:text-[#F8FAFC]"
              >
                Galeri Karya
              </button>
              <button
                type="button"
                onClick={() => navigate('/kontak')}
                className="transition-colors hover:text-[#F8FAFC]"
              >
                Kontak
              </button>
              <button
                type="button"
                onClick={() => setLegalDialog('privacy')}
                className="transition-colors hover:text-[#F8FAFC]"
              >
                Kebijakan Privasi
              </button>
              <button
                type="button"
                onClick={() => setLegalDialog('terms')}
                className="transition-colors hover:text-[#F8FAFC]"
              >
                Syarat &amp; Ketentuan
              </button>
              <button
                type="button"
                onClick={() => navigate('/admin/login')}
                className="transition-colors hover:text-[#22D3EE]"
              >
                Login Admin
              </button>
            </div>
          </div>

          <div className="mt-6 border-t border-slate-800/80 pt-5 text-xs text-slate-500">
            © {new Date().getFullYear()} SEKOLAH AI KITA (SAKITA). Seluruh hak cipta dilindungi.
          </div>
        </div>
      </footer>

      {/* Desktop Subtle Floating WhatsApp Button */}
      <a
        href={waLink}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => handleTrackWhatsappClick('floating_desktop_wa')}
        aria-label="Konsultasi via WhatsApp Admin SAKITA"
        className="no-print fixed bottom-5 left-5 z-30 hidden h-10 items-center gap-2 rounded-full border border-[#10B981]/40 bg-[#0F172A]/95 px-4 text-xs font-semibold text-[#F8FAFC] shadow-lg backdrop-blur-md transition-colors hover:border-[#10B981] hover:text-[#10B981] lg:inline-flex"
      >
        <MessageCircle className="h-4 w-4 text-[#10B981]" />
        <span>Konsultasi via WhatsApp</span>
      </a>

      {/* Mobile Sticky Bottom CTA Bar */}
      {!isAnyModalOpen && (
        <div
          role="region"
          aria-label="Aksi Cepat Pendaftaran"
          className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-slate-800/95 bg-[#080F1D]/95 px-3.5 py-2.5 shadow-[0_-10px_28px_-10px_rgba(0,0,0,0.8)] backdrop-blur-md lg:hidden"
        >
          <div className="mx-auto flex max-w-lg items-center justify-between gap-2.5">
            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase tracking-wider text-[#94A3B8]">
                {hasActiveEarlyBird ? 'Early Bird' : 'Biaya Pelatihan'}
              </p>
              <div className="flex items-baseline gap-1.5">
                <p className="font-mono text-sm font-bold text-[#EBD077] tabular-nums">
                  {startingPrice === 0 ? 'Gratis' : formatRupiah(startingPrice)}
                </p>
                {hasActiveEarlyBird &&
                  promoConfig.showStrikethrough &&
                  startingNormalPrice > startingPrice && (
                    <span className="font-mono text-[10px] text-slate-400 line-through tabular-nums">
                      {formatRupiah(startingNormalPrice)}
                    </span>
                  )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleTrackWhatsappClick('mobile_sticky_wa')}
                aria-label="Konsultasi via WhatsApp"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#10B981]/45 bg-[#0F172A] text-[#10B981]"
              >
                <MessageCircle className="h-4 w-4" />
              </a>
              <button
                type="button"
                disabled={isProgramClosed}
                onClick={() => goToRegister()}
                className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold text-[#080F1D] transition-colors disabled:opacity-50 whitespace-nowrap ${
                  hasActiveEarlyBird && !isProgramClosed && !isProgramFull
                    ? 'bg-gradient-to-r from-[#D4AF37] to-[#E5C55C]'
                    : 'bg-[#22D3EE] hover:bg-[#22D3EE]/90'
                }`}
              >
                <span>
                  {isProgramClosed
                    ? 'Ditutup'
                    : isProgramFull
                      ? 'Daftar Tunggu'
                      : hasActiveEarlyBird
                        ? 'Amankan Harga Promo'
                        : 'Daftar Sekarang'}
                </span>
                {!isProgramClosed && <ArrowRight className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Facilities & Venue Gallery Modal */}
      {facilitiesModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="facilities-modal-title"
          onClick={() => setFacilitiesModalOpen(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#040914]/85 p-0 backdrop-blur-sm sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl border border-slate-700/90 bg-[#0F172A] shadow-2xl sm:rounded-2xl"
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-800 bg-[#080F1D] px-5 py-4">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#22D3EE]">
                  Lokasi &amp; Fasilitas Resmi
                </p>
                <h3
                  id="facilities-modal-title"
                  className="font-display text-base font-bold text-[#F8FAFC] sm:text-lg"
                >
                  {activeProgram.location}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setFacilitiesModalOpen(false)}
                aria-label="Tutup rincian fasilitas lokasi"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0F172A] px-3 text-xs font-semibold text-slate-200 hover:border-[#22D3EE] hover:text-[#22D3EE]"
              >
                <X className="h-4 w-4" />
                <span>Tutup</span>
              </button>
            </div>

            <div className="overflow-y-auto p-5 sm:p-6">
              <div className="rounded-xl border border-[#D4AF37]/30 bg-[#080F1D]/80 p-4">
                <p className="font-mono text-[11px] font-semibold text-[#EBD077]">
                  Fasilitas {activeProgram.name}
                </p>
                <ul className="mt-3 grid grid-cols-1 gap-2 text-xs text-[#CBD5E1] sm:grid-cols-2">
                  {venueFacilities.map((fac) => (
                    <li key={fac} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                      <span>{fac}</span>
                    </li>
                  ))}
                </ul>
                {isNonLodgingBootcamp && (
                  <p className="mt-3 border-t border-slate-800 pt-2.5 text-[11px] text-[#94A3B8]">
                    Biaya pelatihan tidak termasuk penginapan.
                  </p>
                )}
              </div>

              {hotelGallery.length > 0 && (
                <div className="mt-5">
                  <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#94A3B8]">
                    Galeri Foto Asli ({hotelGallery.length} Foto)
                  </p>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {hotelGallery.map((photo, idx) => (
                      <figure
                        key={`${photo.url}-${idx}`}
                        className="overflow-hidden rounded-xl border border-slate-800 bg-[#080F1D]"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewPhoto({
                              url: photo.url,
                              caption: photo.caption || `Foto ${activeProgram.location}`,
                            })
                          }
                          className="block w-full overflow-hidden"
                        >
                          <ResolvedAssetImage
                            src={photo.url}
                            alt={photo.caption || `Foto ${activeProgram.location}`}
                            className="aspect-[16/10] w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                          />
                        </button>
                        {photo.caption && (
                          <figcaption className="px-3 py-2 text-xs text-[#94A3B8]">
                            {photo.caption}
                          </figcaption>
                        )}
                      </figure>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Legal Modals */}
      <LegalModal
        open={legalDialog === 'privacy'}
        title="Kebijakan Privasi — SEKOLAH AI KITA (SAKITA)"
        content={settings.privacyPolicy}
        onClose={() => setLegalDialog(null)}
      />
      <LegalModal
        open={legalDialog === 'terms'}
        title="Syarat dan Ketentuan Pendaftaran"
        content={settings.termsConditions}
        onClose={() => setLegalDialog(null)}
      />

      {/* Photo Lightbox */}
      {previewPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={previewPhoto.caption}
          onClick={() => setPreviewPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#080F1D]/92 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-700 bg-[#0F172A] shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setPreviewPhoto(null)}
              aria-label="Tutup tampilan foto"
              className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-700 bg-[#080F1D]/85 text-[#F8FAFC] transition-colors hover:border-[#22D3EE] hover:text-[#22D3EE]"
            >
              <X className="h-4 w-4" />
            </button>
            <ResolvedAssetImage
              src={previewPhoto.url}
              alt={previewPhoto.caption}
              className="max-h-[78vh] w-full bg-[#080F1D] object-contain"
            />
            {previewPhoto.caption && (
              <div className="border-t border-slate-800 px-5 py-3 text-sm text-[#F8FAFC]">
                {previewPhoto.caption}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
