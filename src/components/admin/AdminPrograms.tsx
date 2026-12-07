import { useMemo, useState } from 'react';
import {
  Archive,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  Gift,
  Globe,
  Image as ImageIcon,
  Layers,
  Link2,
  Loader2,
  Lock,
  MapPin,
  Package,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import {
  DEFAULT_MERANGIN_FREE_CLASS,
  DEFAULT_PALEMBANG_PROGRAM,
  DEFAULT_PROGRAM,
  INITIAL_FACILITIES,
  INITIAL_PROJECTS,
  MERANGIN_FREE_CLASS_ID,
  PROGRAM_CATEGORIES,
  PROGRAM_EVENT_TYPES,
  TRAINING_PACKAGE_LIST,
  getProgramFormatLabel,
  getProgramPackages,
  getProgramStartingPrice,
  getProgramStatusLabel,
} from '../../lib/defaults';
import { computeRemainingSeats, formatRupiah } from '../../lib/format';
import {
  DEFAULT_LEARNING_TRACKS,
  PROGRAM_TYPE_OPTIONS,
} from '../../lib/institutionalDefaults';
import {
  DEFAULT_INACTIVE_PROMO_CONFIG,
  PALEMBANG_PROGRAM_ID,
  evaluateProgramPromo,
  formatIndoDateShort,
  getProgramPromoConfig,
  resolvePackagePricing,
} from '../../lib/pricing';
import {
  deleteFreeClassRegistration,
  deleteProgram,
  saveProgram,
  seedMeranginFreeClassDraft,
  seedPalembangDraftProgram,
  uploadAdminAsset,
} from '../../lib/sakitaService';
import { useServerClock } from '../../lib/serverClock';
import { ResolvedAssetImage } from '../ResolvedAssetImage';
import type {
  FreeClassRegistration,
  FreeRedirectMode,
  HotelPhotoItem,
  LearningTrack,
  Program,
  ProgramDaySchedule,
  ProgramFormat,
  ProgramPromoConfig,
  ProgramStatus,
  ProgramType,
  ProjectItem,
  PromoStatus,
  Registration,
  TargetAudienceItem,
  TrainerProfile,
  TrainingPackageOption,
} from '../../types';

interface AdminProgramsProps {
  programs: Program[];
  trainers?: TrainerProfile[];
  registrations?: Registration[];
  learningTracks?: LearningTrack[];
  freeRegistrations?: FreeClassRegistration[];
  onPreviewProgram?: (slug: string, isFree?: boolean) => void;
}

type EditorTab = 'info' | 'paket' | 'mentor' | 'materi' | 'fasilitas';

const ICON_OPTIONS = [
  { value: 'UserPlus', label: 'Pendaftaran / PPDB' },
  { value: 'Wallet', label: 'Keuangan / SPP' },
  { value: 'BookOpen', label: 'Akademik / Modul' },
  { value: 'ClipboardCheck', label: 'Evaluasi / Ujian' },
  { value: 'CalendarCheck', label: 'Absensi / Jadwal' },
  { value: 'BookMarked', label: 'Tahfidz / Literasi' },
  { value: 'Building2', label: 'Manajemen Lembaga' },
  { value: 'Utensils', label: 'Operasional / Layanan' },
  { value: 'LayoutDashboard', label: 'Dashboard / Analitik' },
  { value: 'Globe', label: 'Website / Digital' },
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]+/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 90);
}

function slugifyPackageCode(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s_-]+/g, '')
    .replace(/[\s-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 40);
}

function getMentorInitials(name: string): string {
  const parts = name
    .replace(/,.*$/, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'MS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function createEmptyProgram(): Program {
  const year = new Date().getFullYear();
  const suffix = Math.random().toString(36).slice(2, 6);
  const id = `sakita-${year}-${suffix}`;
  return {
    id,
    slug: id,
    name: '',
    batchLabel: `PROGRAM PELATIHAN AI ${year}`,
    category: PROGRAM_CATEGORIES[0],
    format: 'offline',
    eventType: PROGRAM_EVENT_TYPES[1],
    description: '',
    dateLabel: '',
    startDateIso: `${year}-12-28T08:00:00+07:00`,
    endDateIso: `${year}-12-30T17:00:00+07:00`,
    durationLabel: '3 Hari · 08.00–17.00 WIB',
    city: '',
    location: '',
    price: 1500000,
    quota: 30,
    confirmedCount: 0,
    reservedCount: 0,
    waitlistCount: 0,
    registrationSeq: 0,
    reservationHours: 48,
    projectCount: 3,
    targetRevenue: 45000000,
    status: 'draft',
    isFeatured: false,
    mentorIds: [],
    packages: [],
    daySchedules: [],
    hotelGallery: [],
    whatsappGroupUrl: '',
    contactWhatsapp: '',
    whatsappMessage: '',
    fridayBreakNote: '',
    seoTitle: '',
    seoDescription: '',
    facilities: [...INITIAL_FACILITIES],
    curriculum: [
      {
        number: '01',
        icon: 'BookOpen',
        title: 'Fondasi & Strategi Pemanfaatan AI',
        description: 'Memahami alur kerja AI secara terstruktur untuk mempercepat produktivitas dan solusi nyata.',
        benefit: 'Peserta langsung menguasai pola prompting dan arsitektur kerja yang rapi.',
      },
      {
        number: '02',
        icon: 'LayoutDashboard',
        title: 'Praktik Membangun Sistem & Aplikasi Digital',
        description: 'Langkah demi langkah merancang dan menyusun proyek digital sesuai kebutuhan lembaga.',
        benefit: 'Menghasilkan prototipe fungsional yang siap diterapkan di unit kerja.',
      },
      {
        number: '03',
        icon: 'Globe',
        title: 'Publikasi, Evaluasi & Pendampingan Mandiri',
        description: 'Cara mempublikasikan hasil karya dan mengembangkannya secara mandiri bersama tim.',
        benefit: 'Lembaga memiliki kemandirian teknologi tanpa ketergantungan vendor.',
      },
    ],
    bannerUrl: '',
    headline: '',
    subheadline: '',
    targetAudience: [],
    promoConfig: { ...DEFAULT_INACTIVE_PROMO_CONFIG },
  };
}

function cloneProgramAsTemplate(source: Program): Program {
  const year = new Date().getFullYear();
  const suffix = Math.random().toString(36).slice(2, 6);
  const id = `sakita-${year}-${suffix}`;
  const baseSlug = slugify(source.slug || source.name) || id;
  return {
    ...source,
    id,
    slug: `${baseSlug.slice(0, 80)}-${suffix}`,
    name: `${source.name} (Angkatan Baru)`,
    city: '',
    confirmedCount: 0,
    reservedCount: 0,
    waitlistCount: 0,
    registrationSeq: 0,
    status: 'draft',
    isFeatured: false,
    mentorIds: [...(source.mentorIds || [])],
    packages: (source.packages || []).map((pkg) => ({
      ...pkg,
      confirmedFacilities: [...(pkg.confirmedFacilities || [])],
    })),
    daySchedules: (source.daySchedules || []).map((d) => ({
      ...d,
      highlights: [...(d.highlights || [])],
    })),
    facilities: [...(source.facilities || [])],
    curriculum: (source.curriculum || []).map((item) => ({ ...item })),
    targetAudience: (source.targetAudience || []).map((item) => ({ ...item })),
    // Isolate per-city media & private WhatsApp/Zoom links on clone
    bannerUrl: '',
    hotelGallery: [],
    headline: source.headline || '',
    subheadline: source.subheadline || '',
    whatsappGroupUrl: '',
    freeRedirectUrl: '',
    freeZoomPrivateUrl: '',
    contactWhatsapp: source.contactWhatsapp || '',
    whatsappMessage: '',
    fridayBreakNote: '',
    seoTitle: '',
    seoDescription: '',
    freeMarketingNarrative: [...(source.freeMarketingNarrative || [])],
    freeExampleApps: [...(source.freeExampleApps || [])],
    freeBonusPoints: [...(source.freeBonusPoints || [])],
    freeFaqs: (source.freeFaqs || []).map((f) => ({ ...f })),
    promoConfig: { ...DEFAULT_INACTIVE_PROMO_CONFIG },
  };
}

export function AdminPrograms({
  programs,
  trainers = [],
  registrations = [],
  learningTracks = [],
  freeRegistrations = [],
  onPreviewProgram,
}: AdminProgramsProps) {
  const { toast } = useToast();
  const trackOptions = learningTracks.length > 0 ? learningTracks : DEFAULT_LEARNING_TRACKS;
  const nowMs = useServerClock();
  const [statusFilter, setStatusFilter] = useState<'all' | ProgramStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editing, setEditing] = useState<{ program: Program; isNew: boolean; autoSlug: boolean } | null>(null);
  const [editorTab, setEditorTab] = useState<EditorTab>('info');
  const [facilitiesText, setFacilitiesText] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [uploadingBonusCover, setUploadingBonusCover] = useState(false);
  const [uploadingHotelPhoto, setUploadingHotelPhoto] = useState(false);
  const [seedingPalembang, setSeedingPalembang] = useState(false);
  const [seedingMerangin, setSeedingMerangin] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Program | null>(null);
  const [deleting, setDeleting] = useState(false);

  const hasPalembangProgram = useMemo(
    () =>
      programs.some(
        (p) => p.id === PALEMBANG_PROGRAM_ID || p.slug === DEFAULT_PALEMBANG_PROGRAM.slug,
      ),
    [programs],
  );

  const hasMeranginProgram = useMemo(
    () =>
      programs.some(
        (p) => p.id === MERANGIN_FREE_CLASS_ID || p.slug === DEFAULT_MERANGIN_FREE_CLASS.slug,
      ),
    [programs],
  );

  const freeRegCountByProgram = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of freeRegistrations) {
      map.set(r.programId, (map.get(r.programId) || 0) + 1);
    }
    return map;
  }, [freeRegistrations]);

  const regCountByProgram = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of registrations) {
      map.set(r.programId, (map.get(r.programId) || 0) + 1);
    }
    return map;
  }, [registrations]);

  const activeRegCountByProgram = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of registrations) {
      if (r.registrationStatus === 'cancelled') continue;
      map.set(r.programId, (map.get(r.programId) || 0) + 1);
    }
    return map;
  }, [registrations]);

  const summary = useMemo(() => {
    const openCount = programs.filter((p) => p.status === 'open').length;
    const upcomingCount = programs.filter((p) => p.status === 'upcoming').length;
    const totalActiveRegs = registrations.filter((r) => r.registrationStatus !== 'cancelled').length;
    return {
      total: programs.length,
      openCount,
      upcomingCount,
      totalActiveRegs,
    };
  }, [programs, registrations]);

  const filteredPrograms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return programs.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.slug || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (p.location || '').toLowerCase().includes(q) ||
        (p.batchLabel || '').toLowerCase().includes(q)
      );
    });
  }, [programs, statusFilter, searchQuery]);

  const openEditor = (program: Program, isNew: boolean, autoSlug = false) => {
    const resolvedPromo = getProgramPromoConfig(program);
    const sourcePackages =
      program.packages && program.packages.length > 0
        ? program.packages
        : program.id === DEFAULT_PROGRAM.id
          ? getProgramPackages(program)
          : [];
    setEditing({
      program: {
        ...program,
        city: program.city || '',
        category: program.category || PROGRAM_CATEGORIES[0],
        format: program.format || 'offline',
        eventType: program.eventType || PROGRAM_EVENT_TYPES[0],
        mentorIds: [...(program.mentorIds || [])],
        packages: sourcePackages.map((pkg) => {
          const normalPrice =
            typeof pkg.normalPrice === 'number'
              ? pkg.normalPrice
              : program.id === DEFAULT_PROGRAM.id || program.id === PALEMBANG_PROGRAM_ID
                ? 2500000
                : pkg.price;
          const promoPrice =
            typeof pkg.promoPrice === 'number' ? pkg.promoPrice : pkg.price;
          return {
            ...pkg,
            normalPrice,
            promoPrice,
            confirmedFacilities: [...(pkg.confirmedFacilities || [])],
          };
        }),
        daySchedules: (program.daySchedules || []).map((d) => ({
          ...d,
          highlights: [...(d.highlights || [])],
        })),
        hotelGallery: (program.hotelGallery || []).map((item) => ({ ...item })),
        facilities: [...(program.facilities || [])],
        curriculum: (program.curriculum || []).map((item) => ({ ...item })),
        targetAudience: (program.targetAudience || []).map((item) => ({ ...item })),
        bannerUrl: program.bannerUrl || '',
        headline: program.headline || '',
        subheadline: program.subheadline || '',
        whatsappGroupUrl: program.whatsappGroupUrl || '',
        contactWhatsapp: program.contactWhatsapp || '',
        whatsappMessage: program.whatsappMessage || '',
        fridayBreakNote: program.fridayBreakNote || '',
        seoTitle: program.seoTitle || '',
        seoDescription: program.seoDescription || '',
        theme: program.theme || '',
        regionLabel: program.regionLabel || '',
        showQuota: Boolean(program.showQuota),
        freeMarketingNarrative: [...(program.freeMarketingNarrative || [])],
        freeSyllabusNote: program.freeSyllabusNote || '',
        freeExampleApps: [...(program.freeExampleApps || [])],
        freeBonusTitle: program.freeBonusTitle || '',
        freeBonusSubtitle: program.freeBonusSubtitle || '',
        freeBonusPoints: [...(program.freeBonusPoints || [])],
        freeBonusAuthor: program.freeBonusAuthor || '',
        freeBonusCoverUrl: program.freeBonusCoverUrl || '',
        freeBonusNote: program.freeBonusNote || '',
        freeZoomPrivateUrl: program.freeZoomPrivateUrl || '',
        freeFaqs: (program.freeFaqs || []).map((f) => ({ ...f })),
        promoConfig: { ...resolvedPromo },
      },
      isNew,
      autoSlug,
    });
    setFacilitiesText((program.facilities || []).join('\n'));
    setEditorTab('info');
  };

  const updateProgramField = <K extends keyof Program>(key: K, value: Program[K]) => {
    setEditing((prev) => (prev ? { ...prev, program: { ...prev.program, [key]: value } } : null));
  };

  const updatePromoField = <K extends keyof ProgramPromoConfig>(
    key: K,
    value: ProgramPromoConfig[K],
  ) => {
    setEditing((prev) => {
      if (!prev) return null;
      const currentPromo = prev.program.promoConfig || getProgramPromoConfig(prev.program);
      return {
        ...prev,
        program: {
          ...prev.program,
          promoConfig: {
            ...currentPromo,
            [key]: value,
          },
        },
      };
    });
  };

  const handleCopyUrl = async (key: string, url: string, title: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedKey(key);
      toast('success', title, url);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2500);
    } catch {
      toast('info', 'Salin tautan secara manual', url);
    }
  };

  const handleUploadBanner = async (file: File | null) => {
    if (!file || !editing) return;
    setUploadingBanner(true);
    try {
      const url = await uploadAdminAsset(file);
      updateProgramField('bannerUrl', url);
      toast('success', 'Banner pelatihan berhasil diunggah', 'Jangan lupa klik Simpan Perubahan.');
    } catch (err) {
      toast('error', 'Unggahan banner gagal', err instanceof Error ? err.message : undefined);
    } finally {
      setUploadingBanner(false);
    }
  };

  const handleUploadHotelPhoto = async (file: File | null) => {
    if (!file || !editing) return;
    const current = editing.program.hotelGallery || [];
    if (current.length >= 12) {
      toast('info', 'Maksimal 12 foto hotel / venue per event.');
      return;
    }
    setUploadingHotelPhoto(true);
    try {
      const url = await uploadAdminAsset(file);
      const nextPhoto: HotelPhotoItem = {
        url,
        caption: editing.program.location || 'Suasana Venue Pelatihan',
      };
      updateProgramField('hotelGallery', [...current, nextPhoto]);
      toast('success', 'Foto venue / hotel berhasil diunggah', 'Jangan lupa klik Simpan Perubahan.');
    } catch (err) {
      toast('error', 'Unggahan foto venue gagal', err instanceof Error ? err.message : undefined);
    } finally {
      setUploadingHotelPhoto(false);
    }
  };

  const handleUpdateHotelCaption = (idx: number, caption: string) => {
    if (!editing) return;
    const next = (editing.program.hotelGallery || []).map((item, i) =>
      i === idx ? { ...item, caption } : item,
    );
    updateProgramField('hotelGallery', next);
  };

  const handleRemoveHotelPhoto = (idx: number) => {
    if (!editing) return;
    const next = (editing.program.hotelGallery || []).filter((_, i) => i !== idx);
    updateProgramField('hotelGallery', next);
  };

  const handleUploadBonusCover = async (file: File | null) => {
    if (!file || !editing) return;
    setUploadingBonusCover(true);
    try {
      const url = await uploadAdminAsset(file);
      updateProgramField('freeBonusCoverUrl', url);
      toast('success', 'Cover E-book berhasil diunggah', 'Jangan lupa klik Simpan Perubahan.');
    } catch (err) {
      toast('error', 'Unggahan cover e-book gagal', err instanceof Error ? err.message : undefined);
    } finally {
      setUploadingBonusCover(false);
    }
  };

  const handleSeedPalembangDraft = async () => {
    if (seedingPalembang) return;
    setSeedingPalembang(true);
    try {
      const res = await seedPalembangDraftProgram();
      if (res === 'created') {
        toast(
          'success',
          'Event Palembang 2027 (Draft) berhasil disinkronkan ke database',
          'Tinjau halaman preview, unggah flyer & foto Hayo Hotel Palembang, lalu klik Publikasikan.',
        );
      } else {
        toast('info', 'Event Palembang 2027 sudah tersimpan di database.');
      }
    } catch (err) {
      toast(
        'error',
        'Gagal menyinkronkan event Palembang',
        err instanceof Error ? err.message : undefined,
      );
    } finally {
      setSeedingPalembang(false);
    }
  };

  const handleSeedMeranginDraft = async () => {
    if (seedingMerangin) return;
    setSeedingMerangin(true);
    try {
      const res = await seedMeranginFreeClassDraft();
      if (res === 'created') {
        toast(
          'success',
          'Free Zoom Class Merangin (Draft) berhasil disinkronkan ke database',
          'Tinjau halaman preview di /kelas-gratis/free-zoom-class-merangin-desember-2026, unggah flyer & cover e-book, lalu klik Publikasikan.',
        );
      } else {
        toast('info', 'Free Zoom Class Merangin sudah tersimpan di database.');
      }
    } catch (err) {
      toast(
        'error',
        'Gagal menyinkronkan Free Zoom Class Merangin',
        err instanceof Error ? err.message : undefined,
      );
    } finally {
      setSeedingMerangin(false);
    }
  };

  // --- Package Builder Handlers ---
  const handleAddPackage = () => {
    if (!editing) return;
    const current = editing.program.packages || [];
    if (current.length >= 6) {
      toast('info', 'Maksimal 6 pilihan paket per event.');
      return;
    }
    const idx = current.length + 1;
    const basePrice = editing.program.price || 1000000;
    const nextPkg: TrainingPackageOption = {
      code: `paket_${idx}`,
      name: `Paket ${idx}`,
      price: basePrice,
      normalPrice: basePrice,
      promoPrice: basePrice,
      includesLodging: false,
      lodgingShortLabel:
        editing.program.format === 'online' ? 'Pelatihan Online Interaktif' : 'Tanpa fasilitas penginapan',
      lodgingDetailLabel:
        editing.program.format === 'online'
          ? 'Akses penuh sesi pelatihan online, rekaman, dan modul praktik'
          : 'Akses penuh seluruh sesi pelatihan (tanpa penginapan hotel)',
      highlightLabel: idx === 1 ? 'Pilihan Hemat' : 'Fasilitas Lebih Lengkap',
      ctaLabel: `Pilih Paket ${idx}`,
      accent: idx % 2 === 0 ? 'gold' : 'cyan',
      confirmedFacilities: ['Akses penuh sesi pelatihan', 'Modul praktik terstruktur'],
    };
    updateProgramField('packages', [...current, nextPkg]);
  };

  const handleLoadSakitaPackages = () => {
    if (!editing) return;
    updateProgramField(
      'packages',
      TRAINING_PACKAGE_LIST.map((pkg) => ({
        ...pkg,
        confirmedFacilities: [...pkg.confirmedFacilities],
      })),
    );
    toast('success', 'Template Paket SAKITA Intensive dimuat.');
  };

  const handleUpdatePackage = <K extends keyof TrainingPackageOption>(
    idx: number,
    field: K,
    value: TrainingPackageOption[K],
  ) => {
    if (!editing) return;
    const next = (editing.program.packages || []).map((pkg, i) =>
      i === idx ? { ...pkg, [field]: value } : pkg,
    );
    updateProgramField('packages', next);
  };

  const handleRemovePackage = (idx: number) => {
    if (!editing) return;
    const next = (editing.program.packages || []).filter((_, i) => i !== idx);
    updateProgramField('packages', next);
  };

  // --- Mentor Assignment Handlers ---
  const handleToggleMentor = (trainerId: string) => {
    if (!editing) return;
    const current = editing.program.mentorIds || [];
    const exists = current.includes(trainerId);
    const next = exists ? current.filter((id) => id !== trainerId) : [...current, trainerId];
    updateProgramField('mentorIds', next);
  };

  // --- Curriculum Handlers ---
  const handleAddCurriculumItem = () => {
    if (!editing) return;
    const nextNum = String(editing.program.curriculum.length + 1).padStart(2, '0');
    const nextItem: ProjectItem = {
      number: nextNum,
      icon: 'LayoutDashboard',
      title: '',
      description: '',
      benefit: '',
    };
    const nextList = [...editing.program.curriculum, nextItem];
    setEditing({
      ...editing,
      program: {
        ...editing.program,
        curriculum: nextList,
        projectCount: Math.max(1, nextList.length),
      },
    });
  };

  const handleUpdateCurriculumItem = (idx: number, field: keyof ProjectItem, value: string) => {
    if (!editing) return;
    const nextList = editing.program.curriculum.map((item, i) =>
      i === idx ? { ...item, [field]: value } : item,
    );
    updateProgramField('curriculum', nextList);
  };

  const handleRemoveCurriculumItem = (idx: number) => {
    if (!editing) return;
    const nextList = editing.program.curriculum
      .filter((_, i) => i !== idx)
      .map((item, i) => ({ ...item, number: String(i + 1).padStart(2, '0') }));
    setEditing({
      ...editing,
      program: {
        ...editing.program,
        curriculum: nextList,
        projectCount: Math.max(1, nextList.length),
      },
    });
  };

  // --- Day Schedules Handlers ---
  const handleAddDaySchedule = () => {
    if (!editing) return;
    const current = editing.program.daySchedules || [];
    if (current.length >= 14) return;
    const nextDay: ProgramDaySchedule = {
      dayLabel: `Hari ${current.length + 1}`,
      dateNote: '',
      focusTitle: '',
      summary: '',
      highlights: [],
    };
    updateProgramField('daySchedules', [...current, nextDay]);
  };

  const handleUpdateDaySchedule = <K extends keyof ProgramDaySchedule>(
    idx: number,
    field: K,
    value: ProgramDaySchedule[K],
  ) => {
    if (!editing) return;
    const next = (editing.program.daySchedules || []).map((d, i) =>
      i === idx ? { ...d, [field]: value } : d,
    );
    updateProgramField('daySchedules', next);
  };

  const handleRemoveDaySchedule = (idx: number) => {
    if (!editing) return;
    const next = (editing.program.daySchedules || []).filter((_, i) => i !== idx);
    updateProgramField('daySchedules', next);
  };

  // --- Target Audience Handlers ---
  const handleAddTargetAudience = () => {
    if (!editing) return;
    const current = editing.program.targetAudience || [];
    if (current.length >= 12) return;
    const next: TargetAudienceItem[] = [...current, { role: '', desc: '' }];
    updateProgramField('targetAudience', next);
  };

  const handleUpdateTargetAudience = (idx: number, field: keyof TargetAudienceItem, value: string) => {
    if (!editing) return;
    const next = (editing.program.targetAudience || []).map((item, i) =>
      i === idx ? { ...item, [field]: value } : item,
    );
    updateProgramField('targetAudience', next);
  };

  const handleRemoveTargetAudience = (idx: number) => {
    if (!editing) return;
    const next = (editing.program.targetAudience || []).filter((_, i) => i !== idx);
    updateProgramField('targetAudience', next);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || saving) return;

    const p = editing.program;
    if (p.name.trim().length < 3 || p.description.trim().length < 10) {
      setEditorTab('info');
      toast('error', 'Nama program (min. 3 karakter) dan deskripsi (min. 10 karakter) wajib diisi.');
      return;
    }
    if (p.dateLabel.trim().length < 3 || p.location.trim().length < 3) {
      setEditorTab('info');
      toast('error', 'Tanggal tampil dan lokasi pelatihan wajib diisi.');
      return;
    }

    // Validate custom packages if present
    const promoConfig = p.promoConfig || getProgramPromoConfig(p);
    const cleanedPackages = (p.packages || [])
      .filter((pkg) => pkg.name.trim().length > 0)
      .map((pkg, idx) => {
        const cleanCode = slugifyPackageCode(pkg.code || pkg.name) || `paket_${idx + 1}`;
        const normalPrice = Math.max(
          0,
          Number(typeof pkg.normalPrice === 'number' ? pkg.normalPrice : pkg.price) || 0,
        );
        const rawPromoPrice = Math.max(
          0,
          Number(typeof pkg.promoPrice === 'number' ? pkg.promoPrice : normalPrice) || 0,
        );
        const promoPrice = Math.min(normalPrice, rawPromoPrice);
        return {
          ...pkg,
          code: cleanCode,
          name: pkg.name.trim(),
          price: promoConfig.enabled ? promoPrice : normalPrice,
          normalPrice,
          promoPrice,
          lodgingShortLabel: pkg.lodgingShortLabel.trim() || (pkg.includesLodging ? 'Dengan penginapan' : 'Tanpa penginapan'),
          lodgingDetailLabel:
            pkg.lodgingDetailLabel.trim() ||
            pkg.lodgingShortLabel.trim() ||
            (pkg.includesLodging ? 'Termasuk fasilitas penginapan' : 'Tanpa fasilitas penginapan'),
          highlightLabel: pkg.highlightLabel.trim() || pkg.name.trim(),
          ctaLabel: pkg.ctaLabel.trim() || `Pilih ${pkg.name.trim()}`,
          confirmedFacilities: (pkg.confirmedFacilities || []).map((f) => f.trim()).filter(Boolean),
        };
      });

    // Check duplicate package codes
    const codeSet = new Set<string>();
    for (const pkg of cleanedPackages) {
      if (codeSet.has(pkg.code)) {
        setEditorTab('paket');
        toast('error', `Kode paket "${pkg.code}" duplikat`, 'Setiap paket harus memiliki kode unik.');
        return;
      }
      codeSet.add(pkg.code);
    }

    setSaving(true);
    try {
      const facilities = facilitiesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 30);

      const cleanedCurriculum = (p.curriculum || [])
        .filter((item) => item.title.trim().length > 0)
        .map((item, idx) => ({
          ...item,
          number: item.number.trim() || String(idx + 1).padStart(2, '0'),
        }));

      const cleanedSchedules = (p.daySchedules || [])
        .filter((d) => d.dayLabel.trim().length > 0 || d.focusTitle.trim().length > 0)
        .map((d, idx) => ({
          dayLabel: d.dayLabel.trim() || `Hari ${idx + 1}`,
          dateNote: d.dateNote.trim(),
          focusTitle: d.focusTitle.trim(),
          summary: d.summary.trim(),
          highlights: (d.highlights || []).map((h) => h.trim()).filter(Boolean),
        }));

      const rawSlug = slugify(p.slug || p.name) || p.id.toLowerCase();
      const slugConflict = programs.some((other) => other.id !== p.id && other.slug === rawSlug);
      const finalSlug = slugConflict ? `${rawSlug}-${p.id.slice(-4)}` : rawSlug;

      const isFreeEvent = Boolean(p.isFree || p.programType === 'free_zoom_class');
      const effectivePrice = isFreeEvent
        ? 0
        : cleanedPackages.length > 0
          ? Math.max(...cleanedPackages.map((pkg) => pkg.normalPrice ?? pkg.price))
          : Math.max(0, Number(p.price) || 0);
      const safeQuota = Math.max(1, Number(p.quota) || 30);

      await saveProgram(
        {
          ...p,
          slug: finalSlug,
          price: effectivePrice,
          quota: safeQuota,
          reservationHours: Math.max(1, Number(p.reservationHours) || 48),
          projectCount: isFreeEvent
            ? Math.max(0, Number(p.projectCount) || cleanedCurriculum.length || 0)
            : Math.max(1, Number(p.projectCount) || cleanedCurriculum.length || 1),
          targetRevenue: isFreeEvent ? 0 : effectivePrice * safeQuota,
          facilities,
          curriculum: cleanedCurriculum,
          packages: isFreeEvent ? [] : cleanedPackages,
          daySchedules: cleanedSchedules,
          promoConfig: isFreeEvent ? { ...DEFAULT_INACTIVE_PROMO_CONFIG, enabled: false } : promoConfig,
        },
        editing.isNew,
        programs,
      );
      const routeBase = isFreeEvent ? '/kelas-gratis' : '/pelatihan';
      toast(
        'success',
        editing.isNew ? 'Program berhasil disimpan' : 'Program diperbarui',
        p.status === 'draft'
          ? `Disimpan sebagai Draft Preview di ${routeBase}/${finalSlug}`
          : `Halaman publik aktif di ${routeBase}/${finalSlug}`,
      );
      setEditing(null);
    } catch (err) {
      toast('error', 'Gagal menyimpan program', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (program: Program, nextStatus: ProgramStatus) => {
    try {
      await saveProgram({ ...program, status: nextStatus }, false);
      toast('success', `Status diubah menjadi ${getProgramStatusLabel(nextStatus)}`);
    } catch (err) {
      toast('error', 'Gagal mengubah status program', err instanceof Error ? err.message : undefined);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteProgram(deleteTarget);
      toast('success', 'Event pelatihan dihapus', `"${deleteTarget.name}" berhasil dihapus.`);
      setDeleteTarget(null);
    } catch (err) {
      toast('error', 'Gagal menghapus event', err instanceof Error ? err.message : undefined);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Program &amp; Event Pelatihan
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Kelola multi-event SAKITA: bootcamp, workshop, kelas online, paket harga khusus, penugasan mentor, dan link halaman event otomatis
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!hasMeranginProgram && (
            <button
              type="button"
              disabled={seedingMerangin}
              onClick={() => void handleSeedMeranginDraft()}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-4 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {seedingMerangin ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Video className="h-4 w-4 text-emerald-700" />
              )}
              <span>Sinkronkan Free Zoom Merangin (Draft)</span>
            </button>
          )}
          {!hasPalembangProgram && (
            <button
              type="button"
              disabled={seedingPalembang}
              onClick={() => void handleSeedPalembangDraft()}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {seedingPalembang ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <MapPin className="h-4 w-4 text-amber-700" />
              )}
              <span>Sinkronkan Palembang 2027 (Draft)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => openEditor(createEmptyProgram(), true, true)}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Buat Event Pelatihan</span>
          </button>
        </div>
      </div>

      {/* Merangin Free Zoom Class Draft Sync Notice */}
      {!hasMeranginProgram && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 px-5 py-4">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              FREE ZOOM CLASS · MERANGIN EDITION SIAP DISINKRONKAN
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-700">
              Program <strong>MERANGIN SEKOLAH AI KITA (SAKITA) — FREE ZOOM CLASS</strong> (Rabu, 9 Desember 2026 · 20.00 WIB · Khusus Sekolah &amp; Pesantren Kabupaten Merangin · Gratis + Bonus E-book) belum tersimpan di Firestore. Klik simpan dalam status <strong>Draft</strong> tanpa mengganggu pelatihan Jambi dan Palembang.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onPreviewProgram && (
              <button
                type="button"
                onClick={() => onPreviewProgram(DEFAULT_MERANGIN_FREE_CLASS.slug, true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Preview Merangin</span>
              </button>
            )}
            <button
              type="button"
              disabled={seedingMerangin}
              onClick={() => void handleSeedMeranginDraft()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap disabled:opacity-60"
            >
              {seedingMerangin ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Video className="h-3.5 w-3.5" />
              )}
              <span>Simpan ke Database (Draft)</span>
            </button>
          </div>
        </div>
      )}

      {/* Multi-City Palembang Draft Sync Notice */}
      {!hasPalembangProgram && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50/70 px-5 py-4">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-amber-800">
              MULTI-CITY EDITION · PALEMBANG 2027 SIAP DISINKRONKAN
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-700">
              Template <strong>SAKITA INTENSIVE AI BOOTCAMP PALEMBANG 2027</strong> (1–3 Januari 2027 · Hayo Hotel Palembang · Promo s.d. 25 Desember 2026) belum tersimpan di Firestore. Klik tombol di samping untuk menyimpannya dalam status <strong>Draft (Preview)</strong> tanpa mengubah data pelatihan Jambi.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onPreviewProgram && (
              <button
                type="button"
                onClick={() => onPreviewProgram(DEFAULT_PALEMBANG_PROGRAM.slug, false)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Preview Palembang</span>
              </button>
            )}
            <button
              type="button"
              disabled={seedingPalembang}
              onClick={() => void handleSeedPalembangDraft()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 text-xs font-semibold text-white hover:bg-amber-700 whitespace-nowrap disabled:opacity-60"
            >
              {seedingPalembang ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>Simpan ke Database (Draft)</span>
            </button>
          </div>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Total Event</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {summary.total}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4">
          <p className="text-xs text-emerald-700">Pendaftaran Dibuka</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-800 tabular-nums">
            {summary.openCount}
          </p>
        </div>
        <div className="rounded-xl border border-sky-200/80 bg-sky-50/40 p-4">
          <p className="text-xs text-sky-700">Segera Dibuka</p>
          <p className="mt-1 font-mono text-2xl font-bold text-sky-800 tabular-nums">
            {summary.upcomingCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Total Pendaftar Aktif</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {summary.totalActiveRegs}
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'draft', label: 'Draft (Preview)' },
              { id: 'open', label: 'Dibuka' },
              { id: 'upcoming', label: 'Segera Dibuka' },
              { id: 'closed', label: 'Ditutup' },
              { id: 'completed', label: 'Selesai' },
              { id: 'archived', label: 'Arsip' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari event, lokasi, kategori..."
            className="h-9 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
          />
        </div>
      </div>

      {/* Events List */}
      <div className="grid grid-cols-1 gap-4">
        {filteredPrograms.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            Tidak ada event pelatihan yang sesuai dengan filter saat ini.
          </div>
        ) : (
          filteredPrograms.map((p) => {
            const isFreeEvent = Boolean(p.isFree || p.programType === 'free_zoom_class');
            const remaining = computeRemainingSeats(p.quota, p.confirmedCount, p.reservedCount);
            const moduleCount = p.curriculum?.length || p.projectCount;
            const sharePath = isFreeEvent
              ? `/kelas-gratis/${p.slug || p.id}`
              : `/pelatihan/${p.slug || p.id}`;
            const fullEventUrl = `${window.location.origin}${sharePath}`;
            const fullRegisterUrl = `${window.location.origin}/pelatihan/${p.slug || p.id}/daftar`;
            const startingPrice = isFreeEvent ? 0 : getProgramStartingPrice(p, nowMs);
            const pkgs = isFreeEvent ? [] : getProgramPackages(p);
            const promoState = evaluateProgramPromo(p, nowMs);
            const totalRegsForEvent = regCountByProgram.get(p.id) || 0;
            const activeRegsForEvent = activeRegCountByProgram.get(p.id) || 0;
            const freeFormRegsForEvent = freeRegCountByProgram.get(p.id) || 0;
            const canDelete =
              totalRegsForEvent === 0 &&
              freeFormRegsForEvent === 0 &&
              p.id !== DEFAULT_PROGRAM.id;
            const assignedMentors =
              p.mentorIds && p.mentorIds.length > 0
                ? trainers.filter((t) => p.mentorIds?.includes(t.id))
                : [];

            return (
              <div key={p.id} className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-indigo-600">{p.id}</span>
                      <span>·</span>
                      {isFreeEvent && (
                        <>
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-emerald-800">
                            <Video className="h-3 w-3" />
                            <span>FREE ZOOM CLASS</span>
                          </span>
                          <span>·</span>
                        </>
                      )}
                      {p.status === 'draft' ? (
                        <span className="rounded bg-amber-100 px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-amber-900">
                          DRAFT (PREVIEW)
                        </span>
                      ) : (
                        <span
                          className={`font-semibold ${
                            p.status === 'open'
                              ? 'text-emerald-700'
                              : p.status === 'upcoming'
                                ? 'text-sky-700'
                                : p.status === 'closed'
                                  ? 'text-amber-700'
                                  : p.status === 'completed'
                                    ? 'text-indigo-700'
                                    : 'text-slate-500'
                          }`}
                        >
                          {getProgramStatusLabel(p.status)}
                        </span>
                      )}
                      {p.city && (
                        <>
                          <span>·</span>
                          <span className="font-semibold text-slate-800">{p.city}</span>
                        </>
                      )}
                      <span>·</span>
                      <span className="font-medium text-slate-700">
                        {getProgramFormatLabel(p.format)}
                      </span>
                      {p.category && (
                        <>
                          <span>·</span>
                          <span>{p.category}</span>
                        </>
                      )}
                      {p.eventType && (
                        <>
                          <span>·</span>
                          <span>{p.eventType}</span>
                        </>
                      )}
                      {p.isFeatured && !isFreeEvent && (
                        <>
                          <span>·</span>
                          <span className="font-semibold text-slate-900">Program Utama</span>
                        </>
                      )}
                      {!isFreeEvent && promoState.isActive && (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                          <Sparkles className="h-3 w-3 text-amber-600" />
                          <span>
                            {promoState.config.name || 'Early Bird'}
                            {promoState.config.endDate
                              ? ` · s.d. ${formatIndoDateShort(promoState.config.endDate)}`
                              : ''}
                          </span>
                        </span>
                      )}
                    </div>

                    <h2 className="mt-1.5 font-display text-lg font-bold text-slate-900">{p.name}</h2>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {p.dateLabel}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {p.location}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {isFreeEvent ? p.freeTimeLabel || p.durationLabel : p.durationLabel} ·{' '}
                        {moduleCount} Materi
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-slate-400" />
                        {assignedMentors.length > 0
                          ? `Mentor: ${assignedMentors.map((m) => m.fullName).join(', ')}`
                          : 'Mentor: Semua Mentor Aktif'}
                      </span>
                    </div>

                    <p className="mt-2 font-mono text-[11px] text-slate-500">
                      URL Halaman: <span className="text-slate-800">{sharePath}</span>
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditor(p, false, false)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditor(cloneProgramAsTemplate(p), true, false)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      <Layers className="h-3.5 w-3.5" />
                      <span>Duplikat</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopyUrl(
                          `event-${p.id}`,
                          fullEventUrl,
                          isFreeEvent ? 'Link promosi kelas gratis disalin' : 'Link halaman event disalin',
                        )
                      }
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      {copiedKey === `event-${p.id}` ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {copiedKey === `event-${p.id}`
                          ? 'Tersalin'
                          : isFreeEvent
                            ? 'Salin Link Promosi'
                            : 'Salin Link Event'}
                      </span>
                    </button>
                    {!isFreeEvent && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyUrl(`reg-${p.id}`, fullRegisterUrl, 'Link formulir daftar disalin')
                        }
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                      >
                        {copiedKey === `reg-${p.id}` ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Link2 className="h-3.5 w-3.5" />
                        )}
                        <span>{copiedKey === `reg-${p.id}` ? 'Tersalin' : 'Link Daftar'}</span>
                      </button>
                    )}
                    {onPreviewProgram && p.status !== 'archived' && (
                      <button
                        type="button"
                        onClick={() => onPreviewProgram(p.slug || p.id, isFreeEvent)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 whitespace-nowrap"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>{p.status === 'draft' ? 'Preview Draft' : 'Lihat Halaman'}</span>
                      </button>
                    )}
                    {p.status === 'open' ? (
                      <button
                        type="button"
                        onClick={() => handleQuickStatus(p, 'closed')}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-800 hover:bg-amber-100 whitespace-nowrap"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        <span>Tutup</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleQuickStatus(p, 'open')}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap"
                      >
                        <Unlock className="h-3.5 w-3.5" />
                        <span>{p.status === 'draft' ? 'Publikasikan' : 'Buka'}</span>
                      </button>
                    )}
                    {p.status !== 'completed' && p.status !== 'archived' && (
                      <button
                        type="button"
                        onClick={() => handleQuickStatus(p, 'completed')}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 whitespace-nowrap"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Selesai</span>
                      </button>
                    )}
                    {p.status !== 'archived' && (
                      <button
                        type="button"
                        onClick={() => handleQuickStatus(p, 'archived')}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-100 whitespace-nowrap"
                      >
                        <Archive className="h-3.5 w-3.5" />
                        <span>Arsipkan</span>
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        title="Hapus event (hanya tersedia jika belum ada pendaftar)"
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 whitespace-nowrap"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Metrics Strip (Strictly separated for Free Zoom Class vs Paid Event) */}
                {isFreeEvent ? (
                  <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-xs sm:grid-cols-5">
                    <div>
                      <span className="text-slate-500">Biaya</span>
                      <p className="mt-0.5 font-mono font-semibold text-emerald-700">GRATIS (Rp0)</p>
                    </div>
                    <div>
                      <span className="text-slate-500">Metode Daftar</span>
                      <p className="mt-0.5 font-semibold text-slate-900">
                        {p.freeRedirectMode === 'whatsapp'
                          ? 'Grup WhatsApp'
                          : p.freeRedirectMode === 'form'
                            ? 'Formulir Internal'
                            : p.freeRedirectMode === 'confirmation'
                              ? 'Popup Konfirmasi'
                              : 'Link Eksternal'}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Pendaftar Form</span>
                      <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                        {p.freeRedirectMode === 'whatsapp'
                          ? 'Via Grup WA'
                          : `${freeFormRegsForEvent} peserta`}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Bonus E-book</span>
                      <p className="mt-0.5 font-semibold text-slate-900">
                        {p.freeBonusTitle?.trim() ? 'Aktif' : 'Tidak ada'}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Tampilan Kuota</span>
                      <p className="mt-0.5 font-semibold text-slate-900">
                        {p.showQuota ? `${p.quota} peserta` : 'Disembunyikan'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-xs sm:grid-cols-6">
                    <div>
                      <span className="text-slate-500">Biaya Mulai</span>
                      <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                        {startingPrice === 0 ? 'Gratis' : formatRupiah(startingPrice)}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Pilihan Paket</span>
                      <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                        {pkgs.length} paket
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Kuota Total</span>
                      <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                        {p.quota} kursi
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Pendaftar Aktif</span>
                      <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                        {activeRegsForEvent} peserta
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Lunas / Reservasi</span>
                      <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                        {p.confirmedCount} / {p.reservedCount}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Sisa Kuota</span>
                      <p className="mt-0.5 font-mono font-semibold text-emerald-700 tabular-nums">
                        {remaining} kursi
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Free Zoom Class Registrants Panel (Isolated from Paid Registrations & Finance) */}
      {freeRegistrations.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                PENDAFTAR KELAS GRATIS ({freeRegistrations.length})
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Data peserta Free Zoom Class dipisahkan dari transaksi berbayar &amp; laporan keuangan.
              </p>
            </div>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-3">Nama Peserta</th>
                  <th className="py-2 pr-3">Kelas Gratis</th>
                  <th className="py-2 pr-3">WhatsApp / Email</th>
                  <th className="py-2 pr-3">Profesi &amp; Kota</th>
                  <th className="py-2 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {freeRegistrations.slice(0, 50).map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-3 font-semibold text-slate-900">
                      {item.fullName}
                      {item.institution && (
                        <span className="block text-[11px] font-normal text-slate-500">
                          {item.institution}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-700">{item.programName}</td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-600">
                      {item.whatsapp}
                      <span className="block font-sans text-slate-500">{item.email}</span>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600">
                      {item.profession} · {item.city}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await deleteFreeClassRegistration(item);
                            toast('success', 'Data pendaftar kelas gratis dihapus');
                          } catch {
                            toast('error', 'Gagal menghapus data pendaftar');
                          }
                        }}
                        className="rounded-md border border-rose-200 px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2 className="font-display text-lg font-bold text-slate-900">Hapus Event Pelatihan?</h2>
            <p className="mt-2 text-sm text-slate-600">
              Event <strong>{deleteTarget.name}</strong> belum memiliki pendaftar dan akan dihapus
              permanen dari database.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Ya, Hapus Event</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit 5-Tab Event Studio Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSave}
            className="flex max-h-[92vh] w-full max-w-4xl flex-col rounded-2xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {editing.isNew ? 'Buat Event Pelatihan Baru' : `Edit Event · ${editing.program.id}`}
                </h2>
                <p className="text-xs text-slate-500">
                  Halaman khusus (/event/{editing.program.slug || editing.program.id}) &amp; formulir pendaftaran otomatis terbentuk
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* 5-Tab Bar */}
            <div className="flex flex-wrap gap-1 border-b border-slate-200 bg-slate-50 px-6 py-2.5">
              {(
                [
                  { id: 'info', label: '1. Info & Jadwal' },
                  {
                    id: 'paket',
                    label:
                      editing.program.isFree || editing.program.programType === 'free_zoom_class'
                        ? '2. Pengaturan Kelas Gratis'
                        : `2. Harga & Promosi (${(editing.program.packages || []).length})`,
                  },
                  { id: 'mentor', label: '3. Mentor & Tampilan' },
                  { id: 'materi', label: `4. Materi (${editing.program.curriculum.length})` },
                  { id: 'fasilitas', label: '5. Fasilitas & SEO' },
                ] as { id: EditorTab; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setEditorTab(t.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    editorTab === t.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              {/* TAB 1: INFO & JADWAL */}
              {editorTab === 'info' && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700">Nama Pelatihan *</label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Workshop AI Pembuatan Bahan Ajar Interaktif untuk Guru"
                      value={editing.program.name}
                      onChange={(e) => {
                        const name = e.target.value;
                        setEditing((prev) => {
                          if (!prev) return null;
                          const nextSlug = prev.autoSlug ? slugify(name) || prev.program.id : prev.program.slug;
                          return { ...prev, program: { ...prev.program, name, slug: nextSlug } };
                        });
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700">
                      Link Halaman Event Khusus (Slug URL)
                    </label>
                    <div className="mt-1 flex items-center overflow-hidden rounded-lg border border-slate-300 bg-slate-50">
                      <span className="border-r border-slate-300 px-3 py-2 font-mono text-xs text-slate-500">
                        /pelatihan/
                      </span>
                      <input
                        type="text"
                        required
                        value={editing.program.slug}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            autoSlug: false,
                            program: { ...editing.program, slug: slugify(e.target.value) },
                          })
                        }
                        placeholder="workshop-ai-guru-2027"
                        className="w-full bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Jenis Program SAKITA (V5.0)
                    </label>
                    <select
                      value={editing.program.programType || 'offline_intensive_bootcamp'}
                      onChange={(e) => {
                        const nextType = e.target.value as ProgramType;
                        const becomesFree = nextType === 'free_zoom_class';
                        setEditing((prev) =>
                          prev
                            ? {
                                ...prev,
                                program: {
                                  ...prev.program,
                                  programType: nextType,
                                  isFree: becomesFree ? true : Boolean(prev.program.isFree),
                                  format: becomesFree ? 'online' : prev.program.format,
                                  price: becomesFree ? 0 : prev.program.price,
                                },
                              }
                            : null,
                        );
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      {PROGRAM_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Tipe Biaya Program
                    </label>
                    <select
                      value={
                        editing.program.isFree || editing.program.programType === 'free_zoom_class'
                          ? 'free'
                          : 'paid'
                      }
                      onChange={(e) => {
                        const isFreeNext = e.target.value === 'free';
                        setEditing((prev) =>
                          prev
                            ? {
                                ...prev,
                                program: {
                                  ...prev.program,
                                  isFree: isFreeNext,
                                  programType: isFreeNext
                                    ? 'free_zoom_class'
                                    : prev.program.programType === 'free_zoom_class'
                                      ? 'online_intensive_class'
                                      : prev.program.programType,
                                  price: isFreeNext ? 0 : prev.program.price || 1500000,
                                },
                              }
                            : null,
                        );
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="paid">Berbayar (Tampil di /pelatihan)</option>
                      <option value="free">Gratis / Free Zoom Class (Tampil di /kelas-gratis)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Bidang Pembelajaran AI
                    </label>
                    <select
                      value={editing.program.learningTrackId || ''}
                      onChange={(e) => updateProgramField('learningTrackId', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="">— Pilih Bidang Pembelajaran (Opsional) —</option>
                      {trackOptions.map((track) => (
                        <option key={track.id} value={track.id}>
                          {track.number}. {track.name} ({track.fieldTitle})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">Kategori Pelatihan</label>
                    <select
                      value={editing.program.category || PROGRAM_CATEGORIES[0]}
                      onChange={(e) => updateProgramField('category', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      {PROGRAM_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">Format Pelaksanaan</label>
                    <select
                      value={editing.program.format || 'offline'}
                      onChange={(e) => updateProgramField('format', e.target.value as ProgramFormat)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="offline">Tatap Muka (Offline)</option>
                      <option value="online">Online Live</option>
                      <option value="hybrid">Hybrid (Offline &amp; Online)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">Status Event</label>
                    <select
                      value={editing.program.status}
                      onChange={(e) => updateProgramField('status', e.target.value as ProgramStatus)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="draft">Draft (Belum Publik — Hanya Preview)</option>
                      <option value="open">Pendaftaran Dibuka (Publik)</option>
                      <option value="upcoming">Segera Dibuka (Publik)</option>
                      <option value="closed">Pendaftaran Ditutup</option>
                      <option value="completed">Selesai</option>
                      <option value="archived">Diarsipkan (Sembunyikan)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">Label Batch / Eyebrow</label>
                    <input
                      type="text"
                      required
                      placeholder="WORKSHOP AI GURU 2027"
                      value={editing.program.batchLabel}
                      onChange={(e) => updateProgramField('batchLabel', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">Tanggal Tampil *</label>
                    <input
                      type="text"
                      required
                      placeholder="15–16 Januari 2027"
                      value={editing.program.dateLabel}
                      onChange={(e) => updateProgramField('dateLabel', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Waktu Mulai (Hitung Mundur, ISO WIB)
                    </label>
                    <input
                      type="text"
                      required
                      value={editing.program.startDateIso}
                      onChange={(e) => updateProgramField('startDateIso', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Waktu Selesai (ISO WIB)
                    </label>
                    <input
                      type="text"
                      required
                      value={editing.program.endDateIso}
                      onChange={(e) => updateProgramField('endDateIso', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">Durasi Pelatihan *</label>
                    <input
                      type="text"
                      required
                      placeholder="2 Hari Praktik Intensif"
                      value={editing.program.durationLabel}
                      onChange={(e) => updateProgramField('durationLabel', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">Kota Pelaksanaan</label>
                    <input
                      type="text"
                      placeholder="Contoh: Palembang, Sumatera Selatan atau Jambi"
                      value={editing.program.city || ''}
                      onChange={(e) => updateProgramField('city', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">Lokasi / Media *</label>
                    <input
                      type="text"
                      required
                      placeholder="Hayo Hotel Palembang / Hotel Grand Makmur Jambi / Online via Zoom"
                      value={editing.program.location}
                      onChange={(e) => updateProgramField('location', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">Kuota Peserta</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={editing.program.quota}
                      onChange={(e) => updateProgramField('quota', Math.max(1, Number(e.target.value)))}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Masa Reservasi Kursi (Jam)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={720}
                      required
                      value={editing.program.reservationHours}
                      onChange={(e) => updateProgramField('reservationHours', Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Jumlah Materi / Proyek
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={editing.program.projectCount}
                      onChange={(e) => updateProgramField('projectCount', Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Link Grup WhatsApp Khusus Peserta Event Ini (Privat)
                    </label>
                    <input
                      type="url"
                      placeholder="https://chat.whatsapp.com/... (terpisah dari kota lain)"
                      value={editing.program.whatsappGroupUrl || ''}
                      onChange={(e) => updateProgramField('whatsappGroupUrl', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Nomor WhatsApp Narahubung Event (Opsional)
                    </label>
                    <input
                      type="text"
                      placeholder="6285121634560 (kosongkan untuk nomor resmi SAKITA)"
                      value={editing.program.contactWhatsapp || ''}
                      onChange={(e) => updateProgramField('contactWhatsapp', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Catatan Jadwal Khusus Hari Jumat (Opsional)
                    </label>
                    <input
                      type="text"
                      placeholder="Khusus hari Jumat: istirahat siang & Shalat Jumat pukul 11.30–13.30 WIB."
                      value={editing.program.fridayBreakNote || ''}
                      onChange={(e) => updateProgramField('fridayBreakNote', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700">
                      Pesan WhatsApp Otomatis Tombol Hubungi Admin (Opsional)
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Assalamu'alaikum, saya tertarik mengikuti pelatihan SAKITA..."
                      value={editing.program.whatsappMessage || ''}
                      onChange={(e) => updateProgramField('whatsappMessage', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700">Deskripsi Pelatihan *</label>
                    <textarea
                      rows={3}
                      required
                      placeholder="Jelaskan secara singkat manfaat, metode praktik, dan hasil akhir pelatihan ini..."
                      value={editing.program.description}
                      onChange={(e) => updateProgramField('description', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={editing.program.isFeatured}
                        onChange={(e) => updateProgramField('isFeatured', e.target.checked)}
                        className="h-4 w-4 rounded accent-slate-900"
                      />
                      <span>Jadikan Program Utama (tampil sebagai program unggulan di halaman beranda)</span>
                    </label>
                  </div>
                </div>
              )}

              {/* TAB 2: HARGA & PROMOSI (OR FREE ZOOM CLASS CONFIG WHEN GRATIS) */}
              {editorTab === 'paket' && (() => {
                const isFreeProgram = Boolean(
                  editing.program.isFree || editing.program.programType === 'free_zoom_class',
                );
                if (isFreeProgram) {
                  const faqsList = editing.program.freeFaqs || [];
                  return (
                    <div className="space-y-6">
                      {/* 1. Pengaturan Umum Free Zoom Class */}
                      <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/40 p-5">
                        <div>
                          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                            PENGATURAN KELAS GRATIS (FREE ZOOM CLASS)
                          </p>
                          <p className="mt-1 text-xs text-slate-600">
                            Program ini berstatus <strong>GRATIS (Rp0)</strong> dan tampil di{' '}
                            <code>/kelas-gratis/{editing.program.slug}</code> tanpa harga, invoice,
                            rekening bank, maupun countdown promo.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700">
                              Tema Kelas
                            </label>
                            <input
                              type="text"
                              value={editing.program.theme || ''}
                              onChange={(e) => updateProgramField('theme', e.target.value)}
                              placeholder="Saatnya Sekolah dan Pesantren Mandiri dalam Teknologi!"
                              className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700">
                              Label Wilayah / Khusus (Opsional)
                            </label>
                            <input
                              type="text"
                              value={editing.program.regionLabel || ''}
                              onChange={(e) => updateProgramField('regionLabel', e.target.value)}
                              placeholder="KHUSUS KABUPATEN MERANGIN"
                              className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700">
                              Waktu Sesi (contoh: 20.00 WIB)
                            </label>
                            <input
                              type="text"
                              value={editing.program.freeTimeLabel || ''}
                              onChange={(e) => updateProgramField('freeTimeLabel', e.target.value)}
                              placeholder="20.00 WIB"
                              className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700">
                              Target Peserta Ringkas
                            </label>
                            <input
                              type="text"
                              value={editing.program.freeTargetAudience || ''}
                              onChange={(e) =>
                                updateProgramField('freeTargetAudience', e.target.value)
                              }
                              placeholder="Khusus sekolah dan pesantren di Kabupaten Merangin"
                              className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700">
                              Metode Pendaftaran Tombol &ldquo;Daftar Gratis&rdquo;
                            </label>
                            <select
                              value={editing.program.freeRedirectMode || 'whatsapp'}
                              onChange={(e) =>
                                updateProgramField(
                                  'freeRedirectMode',
                                  e.target.value as FreeRedirectMode,
                                )
                              }
                              className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                            >
                              <option value="whatsapp">Arahkan Langsung ke Grup WhatsApp Resmi</option>
                              <option value="form">Form Pendaftaran Ringan SAKITA (Tersimpan di Admin)</option>
                              <option value="confirmation">Popup Konfirmasi Akses</option>
                              <option value="external">Link Pendaftaran Eksternal</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-700">
                              Link Grup WhatsApp / Tujuan Daftar (Aktif Publik)
                            </label>
                            <input
                              type="url"
                              value={editing.program.freeRedirectUrl || ''}
                              onChange={(e) => {
                                updateProgramField('freeRedirectUrl', e.target.value);
                                if (e.target.value.includes('chat.whatsapp.com')) {
                                  updateProgramField('whatsappGroupUrl', e.target.value);
                                }
                              }}
                              placeholder="https://chat.whatsapp.com/..."
                              className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700">
                              Link Zoom Meeting Privat (Hanya Tersimpan di Admin — Tidak Tampil Publik)
                            </label>
                            <input
                              type="url"
                              value={editing.program.freeZoomPrivateUrl || ''}
                              onChange={(e) => updateProgramField('freeZoomPrivateUrl', e.target.value)}
                              placeholder="https://us02web.zoom.us/j/... (opsional)"
                              className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs"
                            />
                          </div>

                          <div className="flex items-end pb-1">
                            <label className="flex w-full items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800">
                              <input
                                type="checkbox"
                                checked={Boolean(editing.program.showQuota)}
                                onChange={(e) => updateProgramField('showQuota', e.target.checked)}
                                className="h-4 w-4 rounded accent-slate-900"
                              />
                              <span>Tampilkan Batas Kuota di Halaman Publik</span>
                            </label>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            Instruksi Pendaftaran &amp; Grup WhatsApp
                          </label>
                          <textarea
                            rows={2}
                            value={editing.program.freeAccessNote || ''}
                            onChange={(e) => updateProgramField('freeAccessNote', e.target.value)}
                            placeholder="Silakan bergabung ke grup WhatsApp resmi peserta. Link Zoom Meeting dan informasi pelaksanaan akan dibagikan melalui grup tersebut."
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-3 text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            Catatan Penjelasan Materi (Disclaimer Kelas Pengenalan vs Bootcamp)
                          </label>
                          <textarea
                            rows={2}
                            value={editing.program.freeSyllabusNote || ''}
                            onChange={(e) => updateProgramField('freeSyllabusNote', e.target.value)}
                            placeholder="Catatan: Free Zoom Class ini merupakan kelas pengenalan dan demonstrasi..."
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-3 text-xs"
                          />
                        </div>
                      </div>

                      {/* 2. Bonus E-book Gratis & Cover */}
                      <div className="space-y-4 rounded-xl border border-amber-200 bg-amber-50/40 p-5">
                        <div className="flex items-center gap-2">
                          <Gift className="h-4 w-4 text-amber-700" />
                          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-amber-900">
                            BONUS EKSKLUSIF PESERTA (E-BOOK GRATIS)
                          </p>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700">
                              Judul E-book
                            </label>
                            <input
                              type="text"
                              value={editing.program.freeBonusTitle || ''}
                              onChange={(e) => updateProgramField('freeBonusTitle', e.target.value)}
                              placeholder="BIKIN APLIKASI DALAM HITUNGAN MENIT"
                              className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700">
                              Subjudul E-book
                            </label>
                            <input
                              type="text"
                              value={editing.program.freeBonusSubtitle || ''}
                              onChange={(e) => updateProgramField('freeBonusSubtitle', e.target.value)}
                              placeholder="E-book Panduan Praktis untuk Pemula."
                              className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            Penulis E-book
                          </label>
                          <input
                            type="text"
                            value={editing.program.freeBonusAuthor || ''}
                            onChange={(e) => updateProgramField('freeBonusAuthor', e.target.value)}
                            placeholder="Ahmad Mahbubi AN, S.H., M.Pd. — Praktisi AI dan Founder SEKOLAH AI KITA"
                            className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            Isi Pembahasan E-book (1 poin per baris)
                          </label>
                          <textarea
                            rows={4}
                            value={(editing.program.freeBonusPoints || []).join('\n')}
                            onChange={(e) =>
                              updateProgramField(
                                'freeBonusPoints',
                                e.target.value.split('\n'),
                              )
                            }
                            placeholder={'Panduan membuat aplikasi dari nol.\nTeknik menyusun prompt yang efektif.'}
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-3 text-xs"
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700">
                              Catatan Bonus E-book (Bukan Link Unduhan Publik)
                            </label>
                            <input
                              type="text"
                              value={editing.program.freeBonusNote || ''}
                              onChange={(e) => updateProgramField('freeBonusNote', e.target.value)}
                              placeholder="Daftar dan ikuti Free Zoom Class untuk mendapatkan bonus e-book gratis."
                              className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-700">
                              Cover E-book Asli (Unggah Gambar)
                            </label>
                            <div className="mt-1 flex items-center gap-2">
                              <input
                                type="text"
                                value={editing.program.freeBonusCoverUrl || ''}
                                onChange={(e) =>
                                  updateProgramField('freeBonusCoverUrl', e.target.value)
                                }
                                placeholder="/assets/... atau klik Unggah"
                                className="h-10 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-xs"
                              />
                              <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                                {uploadingBonusCover ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Upload className="h-3.5 w-3.5" />
                                )}
                                <span>Unggah</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) =>
                                    void handleUploadBonusCover(e.target.files?.[0] || null)
                                  }
                                />
                              </label>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* 3. Narasi Pemasaran & Contoh Aplikasi */}
                      <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-5">
                        <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-800">
                          NARASI PEMASARAN, CONTOH APLIKASI &amp; FAQ
                        </p>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            Narasi Pemasaran Halaman Detail (1 paragraf per baris)
                          </label>
                          <textarea
                            rows={5}
                            value={(editing.program.freeMarketingNarrative || []).join('\n')}
                            onChange={(e) =>
                              updateProgramField(
                                'freeMarketingNarrative',
                                e.target.value.split('\n'),
                              )
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-3 text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            Contoh Aplikasi Pendidikan (1 item per baris, maks. 20)
                          </label>
                          <textarea
                            rows={4}
                            value={(editing.program.freeExampleApps || []).join('\n')}
                            onChange={(e) =>
                              updateProgramField(
                                'freeExampleApps',
                                e.target.value.split('\n'),
                              )
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-3 text-xs"
                          />
                        </div>

                        <div className="space-y-3 border-t border-slate-200 pt-4">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-700">
                              FAQ Free Zoom Class ({faqsList.length})
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateProgramField('freeFaqs', [
                                  ...faqsList,
                                  { question: '', answer: '' },
                                ])
                              }
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              <span>Tambah FAQ</span>
                            </button>
                          </div>

                          {faqsList.map((faq, idx) => (
                            <div
                              key={idx}
                              className="space-y-2 rounded-lg border border-slate-200 bg-white p-3"
                            >
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={faq.question}
                                  onChange={(e) => {
                                    const next = faqsList.map((f, i) =>
                                      i === idx ? { ...f, question: e.target.value } : f,
                                    );
                                    updateProgramField('freeFaqs', next);
                                  }}
                                  placeholder={`Pertanyaan #${idx + 1}`}
                                  className="h-9 flex-1 rounded-lg border border-slate-300 px-3 text-xs font-semibold"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateProgramField(
                                      'freeFaqs',
                                      faqsList.filter((_, i) => i !== idx),
                                    )
                                  }
                                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              <textarea
                                rows={2}
                                value={faq.answer}
                                onChange={(e) => {
                                  const next = faqsList.map((f, i) =>
                                    i === idx ? { ...f, answer: e.target.value } : f,
                                  );
                                  updateProgramField('freeFaqs', next);
                                }}
                                placeholder="Jawaban singkat dan jelas..."
                                className="w-full rounded-lg border border-slate-300 p-2.5 text-xs"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                }

                const promoCfg = editing.program.promoConfig || getProgramPromoConfig(editing.program);
                const previewPromoState = evaluateProgramPromo(editing.program, nowMs);
                return (
                <div className="space-y-5">
                  {/* PENGATURAN HARGA & PROMOSI */}
                  <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200/70 pb-3">
                      <div>
                        <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-amber-800">
                          PENGATURAN HARGA &amp; PROMOSI
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          Atur promosi Early Bird khusus untuk event ini secara independen tanpa memengaruhi event pelatihan lain.
                        </p>
                      </div>
                      <span
                        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                          previewPromoState.isActive
                            ? 'bg-emerald-100 text-emerald-800'
                            : promoCfg.enabled
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {previewPromoState.isActive
                          ? 'Status Live: Promo Aktif'
                          : !promoCfg.enabled
                            ? 'Status Live: Nonaktif (Harga Normal)'
                            : promoCfg.status === 'paused'
                              ? 'Status Live: Dijeda'
                              : previewPromoState.isExpired
                                ? 'Status Live: Berakhir (Harga Normal)'
                                : 'Status Live: Menunggu Jadwal Mulai'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800">
                        <input
                          type="checkbox"
                          checked={promoCfg.enabled}
                          onChange={(e) => updatePromoField('enabled', e.target.checked)}
                          className="h-4 w-4 rounded accent-slate-900"
                        />
                        <span>Aktifkan Early Bird / Promosi Event Ini</span>
                      </label>

                      <div>
                        <label className="block text-[11px] font-medium text-slate-700">
                          Status Promosi
                        </label>
                        <select
                          value={promoCfg.status}
                          onChange={(e) => updatePromoField('status', e.target.value as PromoStatus)}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                        >
                          <option value="auto">Otomatis (mengikuti jadwal tanggal &amp; waktu)</option>
                          <option value="active">Aktif (berjalan hingga batas waktu berakhir)</option>
                          <option value="paused">Dijeda Sementara (tampilkan harga normal)</option>
                          <option value="ended">Diakhiri / Selesai (beralih ke harga normal)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-700">
                          Tanggal Mulai (Opsional)
                        </label>
                        <input
                          type="date"
                          value={promoCfg.startDate || ''}
                          onChange={(e) => updatePromoField('startDate', e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-700">
                          Tanggal Berakhir Early Bird
                        </label>
                        <input
                          type="date"
                          value={promoCfg.endDate || ''}
                          onChange={(e) => updatePromoField('endDate', e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-700">
                          Jam Berakhir (HH:MM:SS)
                        </label>
                        <input
                          type="text"
                          value={promoCfg.endTime || '23:59:59'}
                          onChange={(e) => updatePromoField('endTime', e.target.value)}
                          placeholder="23:59:59"
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-700">
                          Timezone
                        </label>
                        <select
                          value={promoCfg.timezone || 'Asia/Jakarta'}
                          onChange={(e) => updatePromoField('timezone', e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        >
                          <option value="Asia/Jakarta">Asia/Jakarta (WIB)</option>
                          <option value="Asia/Makassar">Asia/Makassar (WITA)</option>
                          <option value="Asia/Jayapura">Asia/Jayapura (WIT)</option>
                          <option value="UTC">UTC</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-700">
                          Nama / Label Promosi
                        </label>
                        <input
                          type="text"
                          value={promoCfg.name}
                          onChange={(e) => updatePromoField('name', e.target.value)}
                          placeholder="EARLY BIRD SPECIAL"
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-700">
                          Judul Promosi
                        </label>
                        <input
                          type="text"
                          value={promoCfg.title}
                          onChange={(e) => updatePromoField('title', e.target.value)}
                          placeholder="Daftar Lebih Awal, Hemat Lebih Banyak!"
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-700">
                          Informasi Harga Normal
                        </label>
                        <input
                          type="text"
                          value={promoCfg.normalPriceNotice}
                          onChange={(e) => updatePromoField('normalPriceNotice', e.target.value)}
                          placeholder="Harga normal Rp2.500.000 berlaku mulai 18 Desember 2026."
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-700">
                          Label Tombol CTA Promosi
                        </label>
                        <input
                          type="text"
                          value={promoCfg.ctaLabel}
                          onChange={(e) => updatePromoField('ctaLabel', e.target.value)}
                          placeholder="Daftar & Amankan Harga Promo"
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-slate-700">
                          Deskripsi Promosi
                        </label>
                        <textarea
                          rows={2}
                          value={promoCfg.description}
                          onChange={(e) => updatePromoField('description', e.target.value)}
                          placeholder="Nikmati harga Early Bird Rp1.950.000 hanya hingga 17 Desember 2026."
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-slate-700">
                          Ketentuan Pembayaran Early Bird
                        </label>
                        <textarea
                          rows={2}
                          value={promoCfg.termsNotice}
                          onChange={(e) => updatePromoField('termsNotice', e.target.value)}
                          placeholder="Harga Early Bird berlaku bagi peserta yang menyelesaikan pembayaran paling lambat..."
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-4 border-t border-amber-200/70 pt-3">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={promoCfg.showCountdown}
                          onChange={(e) => updatePromoField('showCountdown', e.target.checked)}
                          className="h-4 w-4 rounded accent-slate-900"
                        />
                        <span>Tampilkan Countdown</span>
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={promoCfg.showStrikethrough}
                          onChange={(e) => updatePromoField('showStrikethrough', e.target.checked)}
                          className="h-4 w-4 rounded accent-slate-900"
                        />
                        <span>Tampilkan Harga Coret</span>
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={promoCfg.showSavings}
                          onChange={(e) => updatePromoField('showSavings', e.target.checked)}
                          className="h-4 w-4 rounded accent-slate-900"
                        />
                        <span>Tampilkan Nominal Penghematan (otomatis)</span>
                      </label>
                    </div>
                  </div>

                  {/* Base Price + Package Actions */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-800">
                          Harga Dasar / Tunggal (Rp)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editing.program.price}
                          onChange={(e) => updateProgramField('price', Math.max(0, Number(e.target.value)))}
                          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
                        />
                        <p className="mt-1 text-[11px] text-slate-500">
                          Dipakai jika daftar paket khusus di bawah dikosongkan (isi 0 untuk event gratis).
                        </p>
                      </div>
                      <div className="flex flex-col justify-end gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={handleLoadSakitaPackages}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Package className="h-3.5 w-3.5" />
                            <span>Muat Paket SAKITA Intensive</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleAddPackage}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Tambah Paket</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {(editing.program.packages || []).length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                      {editing.program.id === DEFAULT_PROGRAM.id
                        ? 'Bootcamp utama otomatis menggunakan paket tunggal SAKITA INTENSIVE AI BOOTCAMP (Early Bird Rp1.950.000 · Normal Rp2.500.000). Klik "Muat Paket SAKITA Intensive" untuk menyesuaikan.'
                        : 'Belum ada paket khusus. Event ini otomatis tampil dengan 1 Paket Reguler memakai Harga Dasar di atas.'}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {(editing.program.packages || []).map((pkg, idx) => {
                        const pkgNormal =
                          typeof pkg.normalPrice === 'number' ? pkg.normalPrice : pkg.price;
                        const pkgPromo =
                          typeof pkg.promoPrice === 'number' ? pkg.promoPrice : pkg.price;
                        const dynamicSavings = Math.max(0, pkgNormal - pkgPromo);
                        const resolvedPreview = resolvePackagePricing(pkg, previewPromoState);

                        return (
                        <div
                          key={`pkg-${idx}`}
                          className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-indigo-600">
                                Paket #{idx + 1} · {pkg.code}
                              </span>
                              <span className="rounded bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 border border-slate-200">
                                Tampil saat ini: {formatRupiah(resolvedPreview.effectivePrice)}
                              </span>
                              {dynamicSavings > 0 && (
                                <span className="rounded bg-emerald-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-800">
                                  Penghematan otomatis: {formatRupiah(dynamicSavings)}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemovePackage(idx)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Hapus Paket</span>
                            </button>
                          </div>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            <div>
                              <label className="block text-[11px] font-medium text-slate-600">
                                Nama Paket *
                              </label>
                              <input
                                type="text"
                                value={pkg.name}
                                onChange={(e) => handleUpdatePackage(idx, 'name', e.target.value)}
                                placeholder="Contoh: SAKITA INTENSIVE AI BOOTCAMP"
                                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-slate-600">
                                Kode Paket (slug unik)
                              </label>
                              <input
                                type="text"
                                value={pkg.code}
                                onChange={(e) =>
                                  handleUpdatePackage(idx, 'code', slugifyPackageCode(e.target.value))
                                }
                                placeholder="sakita_intensive"
                                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-700">
                                Harga Normal (Rp)
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={pkgNormal}
                                onChange={(e) => {
                                  const nextNormal = Math.max(0, Number(e.target.value));
                                  const nextList = (editing.program.packages || []).map((item, i) =>
                                    i === idx
                                      ? {
                                          ...item,
                                          normalPrice: nextNormal,
                                          price: promoCfg.enabled ? item.promoPrice ?? nextNormal : nextNormal,
                                        }
                                      : item,
                                  );
                                  updateProgramField('packages', nextList);
                                }}
                                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-amber-800">
                                Harga Early Bird / Promo (Rp)
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={pkgPromo}
                                onChange={(e) => {
                                  const nextPromo = Math.max(0, Number(e.target.value));
                                  const nextList = (editing.program.packages || []).map((item, i) =>
                                    i === idx
                                      ? {
                                          ...item,
                                          promoPrice: nextPromo,
                                          price: promoCfg.enabled ? nextPromo : item.normalPrice ?? nextPromo,
                                        }
                                      : item,
                                  );
                                  updateProgramField('packages', nextList);
                                }}
                                className="mt-1 w-full rounded-lg border border-amber-300 bg-amber-50/40 px-3 py-1.5 font-mono text-xs font-semibold text-slate-900"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div>
                              <label className="block text-[11px] font-medium text-slate-600">
                                Label Highlight
                              </label>
                              <input
                                type="text"
                                value={pkg.highlightLabel}
                                onChange={(e) => handleUpdatePackage(idx, 'highlightLabel', e.target.value)}
                                placeholder="Contoh: Pilihan Hemat / Rekomendasi"
                                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-slate-600">
                                Keterangan Singkat Akomodasi / Akses
                              </label>
                              <input
                                type="text"
                                value={pkg.lodgingShortLabel}
                                onChange={(e) =>
                                  handleUpdatePackage(idx, 'lodgingShortLabel', e.target.value)
                                }
                                placeholder="Tanpa penginapan / Dengan penginapan"
                                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-slate-600">
                                Warna Aksen Kartu
                              </label>
                              <select
                                value={pkg.accent}
                                onChange={(e) =>
                                  handleUpdatePackage(idx, 'accent', e.target.value as 'cyan' | 'gold')
                                }
                                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                              >
                                <option value="cyan">Cyan (Standar SAKITA)</option>
                                <option value="gold">Gold (Premium / Unggulan)</option>
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                              <label className="block text-[11px] font-medium text-slate-600">
                                Label Tombol CTA
                              </label>
                              <input
                                type="text"
                                value={pkg.ctaLabel}
                                onChange={(e) => handleUpdatePackage(idx, 'ctaLabel', e.target.value)}
                                placeholder="Pilih Paket Ini"
                                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                              />
                            </div>
                            <div className="flex items-end pb-1">
                              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                                <input
                                  type="checkbox"
                                  checked={pkg.includesLodging}
                                  onChange={(e) =>
                                    handleUpdatePackage(idx, 'includesLodging', e.target.checked)
                                  }
                                  className="h-4 w-4 rounded accent-slate-900"
                                />
                                <span>Termasuk fasilitas penginapan hotel</span>
                              </label>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-medium text-slate-600">
                              Detail Fasilitas Paket (satu baris per poin)
                            </label>
                            <textarea
                              rows={3}
                              value={(pkg.confirmedFacilities || []).join('\n')}
                              onChange={(e) =>
                                handleUpdatePackage(
                                  idx,
                                  'confirmedFacilities',
                                  e.target.value.split('\n'),
                                )
                              }
                              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                            />
                          </div>
                        </div>
                        );
                      })}
                    </div>
                  )}
                </div>
                );
              })()}

              {/* TAB 3: MENTOR & TAMPILAN */}
              {editorTab === 'mentor' && (
                <div className="space-y-5">
                  {/* Mentor Assignment */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          Penugasan Mentor untuk Event Ini
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Pilih mentor yang mengajar pada event ini. Jika tidak ada yang dicentang,
                          halaman event otomatis menampilkan seluruh mentor SAKITA yang berstatus Publik.
                        </p>
                      </div>
                      {(editing.program.mentorIds || []).length > 0 && (
                        <button
                          type="button"
                          onClick={() => updateProgramField('mentorIds', [])}
                          className="text-xs font-semibold text-indigo-600 hover:underline"
                        >
                          Reset ke Semua Mentor Aktif
                        </button>
                      )}
                    </div>

                    {trainers.length === 0 ? (
                      <p className="mt-3 text-xs text-slate-500">
                        Belum ada daftar mentor dimuat. Tambahkan mentor melalui menu Manajemen Mentor.
                      </p>
                    ) : (
                      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {trainers.map((mentor) => {
                          const selected = (editing.program.mentorIds || []).includes(mentor.id);
                          return (
                            <label
                              key={mentor.id}
                              className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors ${
                                selected
                                  ? 'border-slate-900 bg-white ring-1 ring-slate-900'
                                  : 'border-slate-200 bg-white hover:bg-slate-50'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={selected}
                                onChange={() => handleToggleMentor(mentor.id)}
                                className="h-4 w-4 rounded accent-slate-900"
                              />
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-900 text-xs font-bold text-cyan-300">
                                {mentor.photoUrl ? (
                                  <ResolvedAssetImage
                                    src={mentor.photoUrl}
                                    alt={mentor.fullName}
                                    className="h-full w-full object-cover object-top"
                                  />
                                ) : (
                                  <span>{getMentorInitials(mentor.fullName)}</span>
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-bold text-slate-900">
                                  {mentor.fullName}
                                </p>
                                <p className="truncate text-[11px] text-slate-500">
                                  {mentor.titlePrimary} · {mentor.isPublished ? 'Publik' : 'Draft'}
                                </p>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Banner Upload */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold text-slate-800">
                      Poster / Banner Khusus Event (Opsional)
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Jika dikosongkan, halaman event otomatis menampilkan pratinjau visual SAKITA yang rapi.
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                        {uploadingBanner ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Upload className="h-4 w-4" />
                        )}
                        <span>{uploadingBanner ? 'Mengunggah...' : 'Unggah Banner / Poster'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) => void handleUploadBanner(e.target.files?.[0] || null)}
                        />
                      </label>
                      {editing.program.bannerUrl && (
                        <button
                          type="button"
                          onClick={() => updateProgramField('bannerUrl', '')}
                          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                        >
                          Hapus Banner
                        </button>
                      )}
                    </div>
                    {editing.program.bannerUrl && (
                      <div className="mt-3 overflow-hidden rounded-lg border border-slate-200 bg-white">
                        <ResolvedAssetImage
                          src={editing.program.bannerUrl}
                          alt="Pratinjau banner pelatihan"
                          className="max-h-48 w-full object-cover"
                        />
                      </div>
                    )}
                  </div>

                  {/* Per-Event Hotel / Venue Photo Gallery */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-slate-800">
                          Galeri Foto Hotel / Venue Khusus Event Ini (Asli)
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Unggah foto asli lokasi pelatihan (misal: Hayo Hotel Palembang). Foto hotel Jambi tidak akan pernah dipakai di kota lain.
                        </p>
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                        {uploadingHotelPhoto ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <ImageIcon className="h-4 w-4" />
                        )}
                        <span>{uploadingHotelPhoto ? 'Mengunggah...' : 'Tambah Foto Venue'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            void handleUploadHotelPhoto(e.target.files?.[0] || null);
                            e.currentTarget.value = '';
                          }}
                        />
                      </label>
                    </div>

                    {(editing.program.hotelGallery || []).length === 0 ? (
                      <p className="mt-3 rounded-lg border border-dashed border-slate-300 bg-white px-4 py-3 text-xs text-slate-500">
                        Belum ada foto venue khusus yang diunggah untuk event ini.
                      </p>
                    ) : (
                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {(editing.program.hotelGallery || []).map((photo, idx) => (
                          <div
                            key={`venue-${idx}-${photo.url.slice(-16)}`}
                            className="overflow-hidden rounded-lg border border-slate-200 bg-white"
                          >
                            <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
                              <ResolvedAssetImage
                                src={photo.url}
                                alt={photo.caption || `Foto venue ${idx + 1}`}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <div className="flex items-center gap-2 p-2.5">
                              <input
                                type="text"
                                value={photo.caption}
                                onChange={(e) => handleUpdateHotelCaption(idx, e.target.value)}
                                placeholder="Keterangan foto (misal: Ballroom Hayo Hotel Palembang)"
                                className="flex-1 rounded border border-slate-300 px-2.5 py-1 text-xs"
                              />
                              <button
                                type="button"
                                onClick={() => handleRemoveHotelPhoto(idx)}
                                aria-label="Hapus foto venue"
                                className="inline-flex items-center justify-center rounded border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Headline & Subheadline */}
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Judul Utama (Hero Headline) — Opsional
                      </label>
                      <input
                        type="text"
                        placeholder="Kosongkan agar otomatis memakai Nama Pelatihan"
                        value={editing.program.headline || ''}
                        onChange={(e) => updateProgramField('headline', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Sub-Judul Singkat (Tagline Hero) — Opsional
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: Praktik Langsung Membuat Bahan Ajar & Media Interaktif Berbasis AI"
                        value={editing.program.subheadline || ''}
                        onChange={(e) => updateProgramField('subheadline', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  {/* Target Audience */}
                  <div className="border-t border-slate-200 pt-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-slate-800">
                          Target Peserta Khusus Pelatihan Ini (Opsional)
                        </p>
                        <p className="text-xs text-slate-500">
                          Jika kosong, halaman otomatis menggunakan daftar target peserta umum SAKITA.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleAddTargetAudience}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Tambah Target</span>
                      </button>
                    </div>

                    {(editing.program.targetAudience || []).length > 0 && (
                      <div className="mt-3 space-y-3">
                        {(editing.program.targetAudience || []).map((item, idx) => (
                          <div
                            key={`ta-${idx}`}
                            className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:grid-cols-12"
                          >
                            <input
                              type="text"
                              placeholder="Peran (misal: Guru & Wali Kelas)"
                              value={item.role}
                              onChange={(e) => handleUpdateTargetAudience(idx, 'role', e.target.value)}
                              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold sm:col-span-4"
                            />
                            <input
                              type="text"
                              placeholder="Penjelasan singkat manfaat untuk peran ini"
                              value={item.desc}
                              onChange={(e) => handleUpdateTargetAudience(idx, 'desc', e.target.value)}
                              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:col-span-7"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveTargetAudience(idx)}
                              aria-label="Hapus target peserta"
                              className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-50 sm:col-span-1"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: MATERI & JADWAL HARIAN */}
              {editorTab === 'materi' && (
                <div className="space-y-6">
                  {/* Curriculum Section */}
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          Daftar Materi / Proyek Praktik
                        </p>
                        <p className="text-xs text-slate-500">
                          Setiap materi otomatis tampil dalam kartu rapi pada halaman event ini.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({
                              ...editing,
                              program: {
                                ...editing.program,
                                curriculum: INITIAL_PROJECTS.map((item) => ({ ...item })),
                                projectCount: INITIAL_PROJECTS.length,
                              },
                            })
                          }
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <span>Muat Template 10 Proyek</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleAddCurriculumItem}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Tambah Materi</span>
                        </button>
                      </div>
                    </div>

                    {editing.program.curriculum.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                        Belum ada materi khusus. Jika dikosongkan, halaman otomatis menampilkan daftar materi default SAKITA.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {editing.program.curriculum.map((item, idx) => (
                          <div
                            key={`curr-${idx}`}
                            className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/80 p-4"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono text-xs font-bold text-indigo-600">
                                Materi #{String(idx + 1).padStart(2, '0')}
                              </span>
                              <div className="flex items-center gap-2">
                                <select
                                  value={item.icon || 'LayoutDashboard'}
                                  onChange={(e) => handleUpdateCurriculumItem(idx, 'icon', e.target.value)}
                                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                                >
                                  {ICON_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                      Ikon: {opt.label}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveCurriculumItem(idx)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>Hapus</span>
                                </button>
                              </div>
                            </div>
                            <input
                              type="text"
                              placeholder="Judul Materi / Proyek Praktik"
                              value={item.title}
                              onChange={(e) => handleUpdateCurriculumItem(idx, 'title', e.target.value)}
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                            />
                            <textarea
                              rows={2}
                              placeholder="Penjelasan materi atau proyek yang dipraktikkan"
                              value={item.description}
                              onChange={(e) => handleUpdateCurriculumItem(idx, 'description', e.target.value)}
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                            />
                            <input
                              type="text"
                              placeholder="Manfaat nyata yang diperoleh peserta"
                              value={item.benefit}
                              onChange={(e) => handleUpdateCurriculumItem(idx, 'benefit', e.target.value)}
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Day-by-day Schedule Section */}
                  <div className="space-y-3 border-t border-slate-200 pt-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          Alur Jadwal Harian (Opsional)
                        </p>
                        <p className="text-xs text-slate-500">
                          Tambahkan pembagian sesi per hari (Hari 1, Hari 2, dst.). Jika kosong, bagian ini otomatis mengikuti jadwal default.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleAddDaySchedule}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Tambah Hari</span>
                      </button>
                    </div>

                    {(editing.program.daySchedules || []).length > 0 && (
                      <div className="space-y-3">
                        {(editing.program.daySchedules || []).map((day, idx) => (
                          <div
                            key={`day-${idx}`}
                            className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/80 p-4"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-xs font-bold text-slate-700">
                                Sesi #{idx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveDaySchedule(idx)}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Hapus</span>
                              </button>
                            </div>
                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                              <input
                                type="text"
                                placeholder="Label Hari (misal: Hari 1)"
                                value={day.dayLabel}
                                onChange={(e) => handleUpdateDaySchedule(idx, 'dayLabel', e.target.value)}
                                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
                              />
                              <input
                                type="text"
                                placeholder="Tanggal / Jam (misal: 15 Jan · 08.00–16.00)"
                                value={day.dateNote}
                                onChange={(e) => handleUpdateDaySchedule(idx, 'dateNote', e.target.value)}
                                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                              />
                              <input
                                type="text"
                                placeholder="Judul Fokus Hari Ini"
                                value={day.focusTitle}
                                onChange={(e) => handleUpdateDaySchedule(idx, 'focusTitle', e.target.value)}
                                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
                              />
                            </div>
                            <textarea
                              rows={2}
                              placeholder="Ringkasan aktivitas & target hasil hari ini..."
                              value={day.summary}
                              onChange={(e) => handleUpdateDaySchedule(idx, 'summary', e.target.value)}
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                            />
                            <textarea
                              rows={2}
                              placeholder="Poin sorotan / sub-materi (opsional, 1 poin per baris)"
                              value={(day.highlights || []).join('\n')}
                              onChange={(e) =>
                                handleUpdateDaySchedule(idx, 'highlights', e.target.value.split('\n'))
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 5: FASILITAS & SEO */}
              {editorTab === 'fasilitas' && (
                <div className="space-y-5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-800">
                      Fasilitas Umum Peserta (satu baris per fasilitas)
                    </label>
                    <textarea
                      rows={7}
                      value={facilitiesText}
                      onChange={(e) => setFacilitiesText(e.target.value)}
                      placeholder="Sertifikat Pelatihan Resmi&#10;Modul Praktik Terstruktur&#10;Pendampingan Langsung Praktisi AI"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="space-y-4 border-t border-slate-200 pt-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                      <Globe className="h-4 w-4 text-indigo-600" />
                      <span>SEO &amp; Pratinjau Tautan Halaman Event</span>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        SEO Title (Opsional)
                      </label>
                      <input
                        type="text"
                        placeholder={`${editing.program.name || 'Nama Event'} — Sekolah AI Kita (SAKITA)`}
                        value={editing.program.seoTitle || ''}
                        onChange={(e) => updateProgramField('seoTitle', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        SEO Meta Description (Opsional)
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Ringkasan singkat event untuk tampilan Google & link preview WhatsApp..."
                        value={editing.program.seoDescription || ''}
                        onChange={(e) => updateProgramField('seoDescription', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                      <p className="font-semibold text-slate-800">Tautan Otomatis Event Ini:</p>
                      <p className="mt-1 font-mono text-indigo-700">
                        {window.location.origin}/pelatihan/{editing.program.slug || editing.program.id}
                      </p>
                      <p className="mt-1 font-mono text-slate-600">
                        {window.location.origin}/pelatihan/{editing.program.slug || editing.program.id}/daftar
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-6 py-4">
              <p className="text-[11px] text-slate-500">
                Perubahan langsung aktif di katalog publik &amp; formulir pendaftaran SAKITA.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>
                    {saving
                      ? 'Menyimpan...'
                      : editing.isNew
                        ? 'Publikasikan Event'
                        : 'Simpan Perubahan'}
                  </span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
