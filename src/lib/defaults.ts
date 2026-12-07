import type {
  BankSettings,
  CommunitySettings,
  DemoAppItem,
  DemoAppStatus,
  FaqItem,
  HotelPhotoItem,
  NotificationSettings,
  Program,
  ProgramDaySchedule,
  ProjectItem,
  Registration,
  TrainerProfile,
  TrainerSectionKey,
  TrainerSectionVisibility,
  TrainingPackageCode,
  TrainingPackageOption,
  WebsiteSettings,
} from '../types';
import {
  DEFAULT_JAMBI_PROMO_CONFIG,
  DEFAULT_PALEMBANG_PROMO_CONFIG,
  PALEMBANG_LEGACY_PROGRAM_SLUG,
  PALEMBANG_PROGRAM_ID,
  PALEMBANG_PROGRAM_SLUG,
  resolvePackagePricing,
} from './pricing';

export const PACKAGE_LEARNING_BENEFITS: string[] = [
  '3 hari pelatihan intensif (08.00–17.00 WIB setiap hari)',
  '10 target proyek digital lintas sektor',
  'Praktik langsung bersama mentor berpengalaman',
  'Ramah pemula tanpa harus menguasai coding',
  'Siap kembangkan untuk kebutuhan pribadi, lembaga, maupun usaha',
];

export const INITIAL_FACILITIES: string[] = [
  '3 hari pelatihan intensif (08.00–17.00 WIB)',
  'Ruang pelatihan di Hotel Grand Makmur Jambi',
  'Makan siang 3 hari',
  'Coffee break 2 kali per hari',
  'Modul pelatihan digital',
  'Template prompt SAKITA',
  'Praktik 10 target proyek digital',
  'Pendampingan langsung mentor',
  'Sertifikat pelatihan',
  'Akses Komunitas SAKITA (setelah verifikasi LUNAS)',
  'Panduan pengembangan lanjutan',
];

export const INITIAL_PALEMBANG_FACILITIES: string[] = [
  'Pelatihan intensif selama 3 hari (08.00–17.00 WIB)',
  'Praktik langsung bersama mentor',
  'Pembelajaran ramah pemula',
  'Materi pembuatan aplikasi',
  'Materi pembuatan website',
  'Materi pembuatan landing page',
  'Materi publikasi aplikasi online',
  '10 target proyek digital',
  '2 kali coffee break setiap hari',
  '1 kali makan siang setiap hari',
];

export const ACTIVE_JAMBI_PACKAGE: TrainingPackageOption = {
  code: 'sakita_intensive',
  name: 'SAKITA INTENSIVE AI BOOTCAMP',
  price: 1950000,
  normalPrice: 2500000,
  promoPrice: 1950000,
  includesLodging: false,
  lodgingShortLabel: 'Biaya tidak termasuk penginapan',
  lodgingDetailLabel:
    'Biaya pelatihan tidak termasuk penginapan (akomodasi diatur secara mandiri oleh peserta)',
  highlightLabel: 'Hemat Rp550.000 (22%)',
  ctaLabel: 'Daftar & Amankan Harga Promo',
  accent: 'gold',
  confirmedFacilities: INITIAL_FACILITIES,
};

export const ACTIVE_PALEMBANG_PACKAGE: TrainingPackageOption = {
  code: 'sakita_intensive',
  name: 'SAKITA INTENSIVE AI BOOTCAMP PALEMBANG 2027',
  price: 1950000,
  normalPrice: 2500000,
  promoPrice: 1950000,
  includesLodging: false,
  lodgingShortLabel: 'Biaya tidak termasuk penginapan',
  lodgingDetailLabel:
    'Biaya pelatihan tidak termasuk penginapan (akomodasi diatur secara mandiri oleh peserta)',
  highlightLabel: 'Hemat Rp550.000 (22%)',
  ctaLabel: 'Daftar & Amankan Harga Promo',
  accent: 'gold',
  confirmedFacilities: INITIAL_PALEMBANG_FACILITIES,
};

/**
 * Active + historical packages dictionary.
 * Active NEW Jambi registrations use `sakita_intensive` exclusively.
 * `paket_hemat` and `paket_premium` are retained strictly for reading/displaying historical participants.
 */
export const TRAINING_PACKAGES: Record<TrainingPackageCode, TrainingPackageOption> = {
  sakita_intensive: ACTIVE_JAMBI_PACKAGE,
  paket_hemat: {
    code: 'paket_hemat',
    name: 'Paket Hemat',
    price: 1950000,
    normalPrice: 2500000,
    promoPrice: 1950000,
    includesLodging: false,
    lodgingShortLabel: 'Tanpa fasilitas penginapan',
    lodgingDetailLabel:
      'Tanpa fasilitas penginapan hotel (akomodasi diatur secara mandiri oleh peserta)',
    highlightLabel: 'Tanpa Penginapan (Skema Lama)',
    ctaLabel: 'Pilih Paket Hemat',
    accent: 'cyan',
    confirmedFacilities: INITIAL_FACILITIES,
  },
  paket_premium: {
    code: 'paket_premium',
    name: 'Paket Premium',
    price: 2700000,
    normalPrice: 3500000,
    promoPrice: 2700000,
    includesLodging: true,
    lodgingShortLabel: 'Dengan fasilitas penginapan (Skema Lama)',
    lodgingDetailLabel:
      'Termasuk fasilitas penginapan di Hotel Grand Makmur, Jambi (skema pendaftaran sebelumnya — perlu konfirmasi admin)',
    highlightLabel: 'Termasuk Penginapan (Skema Lama)',
    ctaLabel: 'Pilih Paket Premium',
    accent: 'gold',
    confirmedFacilities: [
      'Menginap di Hotel Grand Makmur, Jambi (hak skema pendaftaran lama)',
      ...INITIAL_FACILITIES,
    ],
  },
};

export const TRAINING_PACKAGE_LIST: TrainingPackageOption[] = [ACTIVE_JAMBI_PACKAGE];

export const PROFESSION_OPTIONS: string[] = [
  'Pengusaha / Pemilik UMKM',
  'Guru / Pendidik',
  'Kepala Sekolah',
  'Pimpinan / Pengurus Pesantren',
  'Pengelola Yayasan / Lembaga Pendidikan',
  'Operator / Admin Sekolah',
  'Aparatur Sipil Negara (ASN)',
  'Kepala Desa / Perangkat Desa',
  'Karyawan Swasta',
  'Staf Perkantoran / Administrasi',
  'Freelancer',
  'Content Creator',
  'Digital Marketer',
  'Konsultan / Trainer',
  'Mahasiswa',
  'Pelajar SMA/SMK/MA',
  'Ibu Rumah Tangga',
  'Pencari Kerja / Fresh Graduate',
  'Profesional / Praktisi',
  'Lainnya',
];

export const INFO_SOURCE_OPTIONS: string[] = [
  'Instagram',
  'Facebook / Meta Ads',
  'WhatsApp / Grup Komunitas',
  'TikTok',
  'YouTube',
  'Rekomendasi Teman / Rekan',
  'Pencarian Google',
  'Lainnya',
];

export const DAILY_SESSION_TIMETABLE: Array<{ time: string; title: string; type: 'session' | 'break' }> = [
  { time: '08.00–10.00 WIB', title: 'Sesi I — Materi Inti & Demonstrasi Praktik', type: 'session' },
  { time: '10.00–10.15 WIB', title: 'Coffee Break I', type: 'break' },
  { time: '10.15–12.00 WIB', title: 'Sesi II — Praktik Terbimbing', type: 'session' },
  { time: '12.00–13.00 WIB', title: 'Makan Siang, Shalat & Istirahat', type: 'break' },
  { time: '13.00–15.00 WIB', title: 'Sesi III — Pengembangan Proyek & Studi Kasus', type: 'session' },
  { time: '15.00–15.30 WIB', title: 'Coffee Break II & Shalat Ashar', type: 'break' },
  { time: '15.30–17.00 WIB', title: 'Praktik Lanjutan, Review & Evaluasi Harian', type: 'session' },
];

export const FRIDAY_SESSION_TIMETABLE: Array<{ time: string; title: string; type: 'session' | 'break' }> = [
  { time: '08.00–10.00 WIB', title: 'Sesi I — Materi Inti & Demonstrasi Praktik', type: 'session' },
  { time: '10.00–10.15 WIB', title: 'Coffee Break I', type: 'break' },
  { time: '10.15–11.30 WIB', title: 'Sesi II — Praktik Terbimbing', type: 'session' },
  { time: '11.30–13.30 WIB', title: 'Makan Siang, Istirahat & Shalat Jumat', type: 'break' },
  { time: '13.30–15.15 WIB', title: 'Sesi III — Pengembangan Proyek & Studi Kasus', type: 'session' },
  { time: '15.15–15.35 WIB', title: 'Coffee Break II & Shalat Ashar', type: 'break' },
  { time: '15.35–17.00 WIB', title: 'Praktik Lanjutan, Review & Evaluasi Harian', type: 'session' },
];

export const INITIAL_JAMBI_DAY_SCHEDULES: ProgramDaySchedule[] = [
  {
    dayLabel: 'Hari 1',
    dateNote: 'Senin, 28 Desember 2026 · 08.00–17.00 WIB',
    focusTitle: 'AI FOUNDATION & WEBSITE CREATION',
    summary:
      'Membangun fondasi cara berpikir berbasis AI, menyusun prompt terstruktur, hingga merancang website profesional dan landing page marketing siap uji coba.',
    highlights: [
      'Pemahaman ekosistem AI modern & cara kerja AI-assisted development',
      'Prompt engineering terstruktur untuk merancang fitur & tampilan aplikasi',
      'Praktik pembuatan Website Profesional & Landing Page Marketing',
      'Review langsung desain, struktur copy, dan responsivitas mobile',
    ],
  },
  {
    dayLabel: 'Hari 2',
    dateNote: 'Selasa, 29 Desember 2026 · 08.00–17.00 WIB',
    focusTitle: 'AI APPLICATION DEVELOPMENT',
    summary:
      'Praktik intensif membangun aplikasi fungsional lengkap dengan alur data, formulir, dashboard, dan simulasi penggunaan untuk bisnis, pendidikan, dan administrasi.',
    highlights: [
      'Eksplorasi arsitektur aplikasi lintas sektor (UMKM, sekolah/pesantren, kantor & desa)',
      'Praktik membangun aplikasi kasir/inventaris, absensi, keuangan/SPP, CBT, & dashboard',
      'Integrasi alur database, peran pengguna, serta keamanan data dasar',
      'Debugging bersama mentor & penyempurnaan fitur sesuai studi kasus peserta',
    ],
  },
  {
    dayLabel: 'Hari 3',
    dateNote: 'Rabu, 30 Desember 2026 · 08.00–17.00 WIB',
    focusTitle: 'DEPLOYMENT & DIGITAL BUSINESS',
    summary:
      'Mempublikasikan aplikasi ke internet agar dapat diakses publik, merancang proyek custom sesuai profesimu, dan memetakan peluang pemanfaatan serta layanan digital.',
    highlights: [
      'Praktik deployment & publikasi aplikasi/website online (termasuk pengaturan domain)',
      'Perancangan Custom Application sesuai ide, profesi, atau usaha masing-masing peserta',
      'Pemetaan biaya operasional domain/hosting/AI secara realistis & transparan',
      'Strategi pemanfaatan karya digital, portofolio, presentasi akhir & sertifikasi',
    ],
  },
];

export const INITIAL_PALEMBANG_DAY_SCHEDULES: ProgramDaySchedule[] = [
  {
    dayLabel: 'Hari 1',
    dateNote: 'Selasa, 2 Februari 2027 · 08.00–17.00 WIB',
    focusTitle: 'AI FOUNDATION & WEBSITE CREATION',
    summary:
      'Membangun fondasi cara berpikir berbasis AI, menyusun prompt terstruktur, hingga merancang website profesional dan landing page marketing siap uji coba.',
    highlights: [
      'Pemahaman ekosistem AI modern & cara kerja AI-assisted development',
      'Prompt engineering terstruktur untuk merancang fitur & tampilan aplikasi',
      'Praktik pembuatan Website Profesional & Landing Page Marketing',
      'Review langsung desain, struktur copy, dan responsivitas mobile',
    ],
  },
  {
    dayLabel: 'Hari 2',
    dateNote: 'Rabu, 3 Februari 2027 · 08.00–17.00 WIB',
    focusTitle: 'AI APPLICATION DEVELOPMENT',
    summary:
      'Praktik intensif membangun aplikasi fungsional lengkap dengan alur data, formulir, dashboard, dan simulasi penggunaan untuk bisnis, pendidikan, dan administrasi.',
    highlights: [
      'Eksplorasi arsitektur aplikasi lintas sektor (UMKM, sekolah/pesantren, kantor & desa)',
      'Praktik membangun aplikasi kasir/inventaris, absensi, keuangan/SPP, CBT, & dashboard',
      'Integrasi alur database, peran pengguna, serta keamanan data dasar',
      'Debugging bersama mentor & penyempurnaan fitur sesuai studi kasus peserta',
    ],
  },
  {
    dayLabel: 'Hari 3',
    dateNote: 'Kamis, 4 Februari 2027 · 08.00–17.00 WIB',
    focusTitle: 'DEPLOYMENT & DIGITAL BUSINESS',
    summary:
      'Mempublikasikan aplikasi ke internet agar dapat diakses publik, merancang proyek custom sesuai profesimu, dan memetakan peluang pemanfaatan serta layanan digital.',
    highlights: [
      'Praktik deployment & publikasi aplikasi/website online (termasuk pengaturan domain)',
      'Perancangan Custom Application sesuai ide, profesi, atau usaha masing-masing peserta',
      'Pemetaan biaya operasional domain/hosting/AI secara realistis & transparan',
      'Strategi pemanfaatan karya digital, portofolio, presentasi akhir & evaluasi mandiri',
    ],
  },
];

export const PROGRAM_CATEGORIES: string[] = [
  'Umum & Profesional',
  'Pendidikan & Pesantren',
  'Guru & Tenaga Pendidik',
  'Bisnis & UMKM',
  'Pemerintahan & Pelayanan Publik',
  'Konten & Kreatif AI',
];

export const PROGRAM_EVENT_TYPES: string[] = [
  'Bootcamp Intensif',
  'Workshop Praktik',
  'Kelas Online Live',
  'Seminar & Webinar',
  'In-House Training',
];

export function isValidTrainingPackageCode(value: unknown): value is TrainingPackageCode {
  return typeof value === 'string' && /^[a-z0-9_-]{2,40}$/.test(value.trim());
}

export function isLegacyFlagshipPackages(packages?: TrainingPackageOption[]): boolean {
  if (!Array.isArray(packages) || packages.length === 0) return false;
  const codes = packages.map((pkg) => pkg.code);
  return (
    !codes.includes('sakita_intensive') &&
    codes.every((code) => code === 'paket_hemat' || code === 'paket_premium')
  );
}

/**
 * Identifies historical Jambi participants registered under the previous 4-day / 2-package (with/without lodging)
 * offering so Admin can proactively follow up without altering historical paid amounts or rights.
 */
export function isAffectedLegacyJambiParticipant(
  record: Pick<
    Registration,
    'programId' | 'packageCode' | 'includesLodging' | 'amount' | 'registrationStatus'
  >,
): boolean {
  if (record.programId !== DEFAULT_PROGRAM.id) return false;
  if (record.registrationStatus === 'cancelled') return false;
  return (
    record.packageCode === 'paket_hemat' ||
    record.packageCode === 'paket_premium' ||
    !record.packageCode ||
    record.includesLodging === true ||
    Number(record.amount) === 2700000
  );
}

// Timestamp when Palembang schedule moved from 1–3 Jan 2027 to 2–4 Feb 2027 (2026-12-07T15:40:00Z)
const PALEMBANG_V8_SCHEDULE_CUTOFF_MS = Date.parse('2026-12-07T15:40:00Z');

/**
 * Identifies Palembang participants who registered prior to the V8 schedule update
 * (1–3 Januari 2027 -> 2–4 Februari 2027) so Admin can review & manually notify them
 * without auto-sending notifications or altering their historical records.
 */
export function isAffectedPalembangScheduleParticipant(
  record: Pick<Registration, 'programId' | 'registrationStatus' | 'createdAt'>,
): boolean {
  if (record.programId !== PALEMBANG_PROGRAM_ID) return false;
  if (record.registrationStatus === 'cancelled') return false;
  const raw = record.createdAt as
    | { toDate?: () => Date; seconds?: number }
    | Date
    | string
    | number
    | undefined;
  let createdMs = NaN;
  if (raw && typeof raw === 'object' && 'toDate' in raw && typeof raw.toDate === 'function') {
    createdMs = raw.toDate().getTime();
  } else if (raw && typeof raw === 'object' && 'seconds' in raw && typeof raw.seconds === 'number') {
    createdMs = raw.seconds * 1000;
  } else if (raw instanceof Date) {
    createdMs = raw.getTime();
  } else if (typeof raw === 'string' || typeof raw === 'number') {
    createdMs = new Date(raw).getTime();
  }
  if (Number.isNaN(createdMs)) return false;
  return createdMs < PALEMBANG_V8_SCHEDULE_CUTOFF_MS;
}

export function getTrainingPackageByCode(
  code?: string | null,
  program?: Program | null,
): TrainingPackageOption | null {
  if (!code) return null;
  if (program) {
    const programPackages = getProgramPackages(program);
    const found = programPackages.find((pkg) => pkg.code === code);
    if (found) return found;
  }
  if (code === 'sakita_intensive') return TRAINING_PACKAGES.sakita_intensive;
  if (code === 'paket_hemat') return TRAINING_PACKAGES.paket_hemat;
  if (code === 'paket_premium') return TRAINING_PACKAGES.paket_premium;
  return null;
}

export function getProgramPackages(program?: Program | null): TrainingPackageOption[] {
  if (!program) return TRAINING_PACKAGE_LIST;
  if (Array.isArray(program.packages) && program.packages.length > 0) {
    if (program.id === DEFAULT_PROGRAM.id && isLegacyFlagshipPackages(program.packages)) {
      return TRAINING_PACKAGE_LIST;
    }
    return program.packages.map((pkg) => ({
      ...pkg,
      normalPrice:
        typeof pkg.normalPrice === 'number' && pkg.normalPrice >= 0
          ? pkg.normalPrice
          : Math.max(0, Number(pkg.price) || 0),
      promoPrice:
        typeof pkg.promoPrice === 'number' && pkg.promoPrice >= 0
          ? pkg.promoPrice
          : Math.max(0, Number(pkg.price) || 0),
    }));
  }
  if (program.id === DEFAULT_PROGRAM.id) {
    return TRAINING_PACKAGE_LIST;
  }
  if (
    program.id === PALEMBANG_PROGRAM_ID ||
    program.slug === PALEMBANG_PROGRAM_SLUG ||
    program.slug === PALEMBANG_LEGACY_PROGRAM_SLUG
  ) {
    return [ACTIVE_PALEMBANG_PACKAGE];
  }
  // Single-price multi-event program synthesizes a clean Reguler package from program.price & facilities
  const safePrice = Math.max(0, Number(program.price) || 0);
  const isOnline = program.format === 'online';
  return [
    {
      code: 'reguler',
      name: safePrice === 0 ? 'Tiket Gratis' : 'Paket Reguler',
      price: safePrice,
      normalPrice: safePrice,
      promoPrice: safePrice,
      includesLodging: false,
      lodgingShortLabel: isOnline ? 'Pelatihan Online Interaktif' : 'Akses Penuh Pelatihan',
      lodgingDetailLabel: isOnline
        ? 'Akses penuh sesi pelatihan online, materi praktik, dan komunitas SAKITA'
        : `Akses penuh pelatihan di ${program.location} (tanpa penginapan hotel)`,
      highlightLabel: safePrice === 0 ? 'Gratis / Tanpa Biaya' : program.durationLabel || 'Akses Penuh',
      ctaLabel: safePrice === 0 ? 'Daftar Gratis Sekarang' : 'Daftar Program Ini',
      accent: 'cyan',
      confirmedFacilities:
        program.facilities && program.facilities.length > 0
          ? program.facilities
          : [
              'Sesi praktik intensif bersama mentor SAKITA',
              'Modul dan panduan praktik terstruktur',
              'Akses Komunitas Sekolah AI Kita (setelah verifikasi)',
            ],
    },
  ];
}

export function getProgramStartingPrice(program?: Program | null, nowMs: number = Date.now()): number {
  const pkgs = getProgramPackages(program);
  if (pkgs.length === 0) return Math.max(0, Number(program?.price) || 0);
  return Math.min(...pkgs.map((p) => resolvePackagePricing(p, program, nowMs).effectivePrice));
}

export function getProgramFormatLabel(format?: Program['format']): string {
  if (format === 'online') return 'Online Live';
  if (format === 'hybrid') return 'Hybrid (Offline & Online)';
  return 'Tatap Muka (Offline)';
}

export function getProgramStatusLabel(status: Program['status']): string {
  switch (status) {
    case 'open':
      return 'Pendaftaran Dibuka';
    case 'upcoming':
      return 'Segera Dibuka';
    case 'draft':
      return 'Draft (Preview)';
    case 'closed':
      return 'Pendaftaran Ditutup';
    case 'completed':
      return 'Selesai';
    case 'archived':
      return 'Diarsipkan';
    default:
      return 'Pendaftaran Dibuka';
  }
}

export function getParticipantPackageInfo(record: {
  packageCode?: TrainingPackageCode;
  packageName?: string;
  includesLodging?: boolean;
}): {
  code: string;
  label: string;
  lodgingShortLabel: string;
  lodgingDetailLabel: string;
  isLegacy: boolean;
} {
  const matched =
    record.packageCode === 'sakita_intensive'
      ? TRAINING_PACKAGES.sakita_intensive
      : record.packageCode === 'paket_hemat'
        ? TRAINING_PACKAGES.paket_hemat
        : record.packageCode === 'paket_premium'
          ? TRAINING_PACKAGES.paket_premium
          : null;
  if (matched) {
    return {
      code: matched.code,
      label: record.packageName?.trim() || matched.name,
      lodgingShortLabel: matched.lodgingShortLabel,
      lodgingDetailLabel: matched.lodgingDetailLabel,
      isLegacy: matched.code === 'paket_hemat' || matched.code === 'paket_premium',
    };
  }
  const hasExplicitLodging = typeof record.includesLodging === 'boolean';
  if (record.packageCode && record.packageName?.trim()) {
    return {
      code: record.packageCode,
      label: record.packageName.trim(),
      lodgingShortLabel: hasExplicitLodging
        ? record.includesLodging
          ? 'Dengan penginapan'
          : 'Tanpa penginapan'
        : 'Sesuai ketentuan program',
      lodgingDetailLabel: hasExplicitLodging
        ? record.includesLodging
          ? 'Termasuk fasilitas penginapan sesuai program terdaftar'
          : 'Tanpa fasilitas penginapan hotel'
        : 'Mengikuti fasilitas program pelatihan terdaftar',
      isLegacy: false,
    };
  }
  return {
    code: 'legacy',
    label: record.packageName?.trim() || 'Data Lama (Belum Tercatat)',
    lodgingShortLabel: hasExplicitLodging
      ? record.includesLodging
        ? 'Dengan penginapan'
        : 'Tanpa penginapan'
      : 'Belum Tercatat',
    lodgingDetailLabel: hasExplicitLodging
      ? record.includesLodging
        ? 'Termasuk fasilitas penginapan di Hotel Grand Makmur, Jambi'
        : 'Tanpa fasilitas penginapan hotel'
      : 'Data pendaftaran sebelum skema pilihan paket diaktifkan (nominal asli tetap terjaga)',
    isLegacy: true,
  };
}

export const INITIAL_PROJECTS: ProjectItem[] = [
  {
    number: '01',
    icon: 'Globe',
    title: 'Website Profesional',
    description:
      'Membangun website profil profesional untuk personal branding, perusahaan, bisnis, maupun lembaga secara responsif.',
    benefit: 'Menghadirkan identitas digital yang kredibel dan mudah ditemukan calon klien atau masyarakat.',
  },
  {
    number: '02',
    icon: 'Rocket',
    title: 'Landing Page Marketing',
    description:
      'Merancang halaman penawaran produk, jasa, atau event dengan struktur copywriting dan tombol konversi yang jelas.',
    benefit: 'Membantu promosi produk, pendaftaran acara, dan kampanye pemasaran lebih terarah.',
  },
  {
    number: '03',
    icon: 'GraduationCap',
    title: 'Aplikasi Manajemen Sekolah & Pesantren',
    description:
      'Membangun fondasi sistem PPDB online, data siswa/santri, akademik, hingga pengelolaan kegiatan lembaga pendidikan.',
    benefit: 'Mendukung digitalisasi sekolah dan pesantren secara mandiri sesuai kebutuhan lembaga.',
  },
  {
    number: '04',
    icon: 'Wallet',
    title: 'Aplikasi Keuangan & SPP',
    description:
      'Sistem pencatatan pembayaran, tagihan rutin, pemasukan, pengeluaran, serta rekap laporan keuangan terstruktur.',
    benefit: 'Memudahkan transparansi arus kas dan meminimalkan kesalahan pencatatan manual.',
  },
  {
    number: '05',
    icon: 'ClipboardCheck',
    title: 'Aplikasi Ujian Online (CBT)',
    description:
      'Platform pembuatan bank soal, pelaksanaan ujian berbasis perangkat digital, penghitungan waktu, dan rekap skor.',
    benefit: 'Evaluasi belajar atau tes seleksi menjadi lebih praktis, hemat kertas, dan cepat dinilai.',
  },
  {
    number: '06',
    icon: 'Store',
    title: 'Aplikasi Kasir & Inventaris UMKM',
    description:
      'Aplikasi kasir (Point of Sale), pencatatan transaksi harian, manajemen produk, stok barang, dan ringkasan penjualan.',
    benefit: 'Membantu pelaku UMKM mengelola penjualan dan stok secara rapi dan terukur.',
  },
  {
    number: '07',
    icon: 'CalendarCheck',
    title: 'Aplikasi Absensi Digital',
    description:
      'Sistem pencatatan kehadiran harian untuk tim kerja, karyawan, pegawai, guru, maupun siswa dalam satu basis data.',
    benefit: 'Rekap kehadiran harian dan bulanan tersedia cepat tanpa rekap kertas berulang.',
  },
  {
    number: '08',
    icon: 'Landmark',
    title: 'Aplikasi Smart Desa & Administrasi',
    description:
      'Solusi administrasi kependudukan, pengarsipan surat, dan pelayanan masyarakat untuk desa atau instansi perkantoran.',
    benefit: 'Mempercepat layanan administrasi publik agar lebih tertib, terdokumentasi, dan transparan.',
  },
  {
    number: '09',
    icon: 'LayoutDashboard',
    title: 'Dashboard Pimpinan & Monitoring',
    description:
      'Halaman ringkasan metrik, grafik kinerja, dan laporan terpusat untuk memantau operasional bisnis maupun lembaga.',
    benefit: 'Membantu pemilik usaha dan pimpinan mengambil keputusan berbasis data yang jelas.',
  },
  {
    number: '10',
    icon: 'Sparkles',
    title: 'Custom Application',
    description:
      'Merancang dan membangun prototipe aplikasi khusus sesuai ide, profesi, tantangan pekerjaan, atau peluang usahamu sendiri.',
    benefit: 'Melatih kemandirian mengubah ide pribadi menjadi solusi digital nyata yang siap dikembangkan.',
  },
];

export const INITIAL_FAQS: FaqItem[] = [
  {
    question: 'Apakah harus bisa coding untuk mengikuti pelatihan ini?',
    answer:
      'Tidak. Pelatihan ini dirancang ramah pemula dan terbuka bagi peserta tanpa latar belakang IT atau pengalaman coding. Kamu akan dibimbing langkah demi langkah menggunakan pendekatan AI-assisted development.',
  },
  {
    question: 'Apakah pelatihan ini hanya untuk sekolah dan pesantren?',
    answer:
      'Tidak. Sekolah dan pesantren tetap menjadi salah satu sektor unggulan SAKITA, namun pelatihan ini terbuka untuk semua kalangan dan profesi—termasuk pengusaha, pemilik UMKM, guru, ASN, perangkat desa, karyawan, freelancer, content creator, mahasiswa, pelajar, dan masyarakat umum.',
  },
  {
    question: 'Apa saja yang akan dipelajari selama 3 hari pelatihan?',
    answer:
      'Hari 1 berfokus pada AI Foundation & Website Creation (pembuatan website profesional dan landing page), Hari 2 pada AI Application Development (praktik membangun aplikasi lintas sektor dan alur data), serta Hari 3 pada Deployment & Digital Business (publikasi online, custom application, dan pemetaan peluang digital).',
  },
  {
    question: 'Apakah 10 proyek digital tersebut semuanya selesai sempurna dalam 3 hari?',
    answer:
      'Sepuluh proyek digital tersebut merupakan target praktik dan eksplorasi selama pelatihan—bukan janji bahwa seluruh sistem kompleks selesai 100% sempurna dalam 3 hari. Fokus utama SAKITA adalah memastikan kamu memahami alur kerja, struktur, dan metode pengembangannya agar mampu melanjutkan serta memodifikasi aplikasi secara mandiri setelah pelatihan.',
  },
  {
    question: 'Kapan dan di mana pelatihan Jambi dilaksanakan?',
    answer:
      'SAKITA Intensive AI Bootcamp dilaksanakan selama 3 hari pada 28–30 Desember 2026 (Senin–Rabu), pukul 08.00–17.00 WIB setiap hari, bertempat di Hotel Grand Makmur Jambi.',
  },
  {
    question: 'Berapa biaya pelatihan dan kapan batas harga promo Early Bird?',
    answer:
      'Biaya pelatihan tersedia dalam satu paket tunggal: harga promo Early Bird Rp1.950.000 (hemat Rp550.000 atau 22%) yang berlaku hingga 17 Desember 2026 pukul 23.59 WIB. Mulai 18 Desember 2026 pukul 00.00 WIB, berlaku harga normal Rp2.500.000.',
  },
  {
    question: 'Apakah biaya pelatihan sudah termasuk penginapan hotel?',
    answer:
      'Tidak. Biaya pelatihan tidak termasuk penginapan hotel agar biaya tetap lebih terjangkau dan fleksibel. Peserta dari luar kota dapat mengatur akomodasi secara mandiri sesuai preferensi.',
  },
  {
    question: 'Apa saja fasilitas yang didapatkan peserta?',
    answer:
      'Peserta mendapatkan 3 hari pelatihan intensif (08.00–17.00 WIB), ruang pelatihan di Hotel Grand Makmur Jambi, makan siang 3 hari, coffee break 2 kali per hari, modul pelatihan digital, template prompt SAKITA, praktik 10 target proyek digital, pendampingan langsung mentor, sertifikat pelatihan, akses Komunitas SAKITA (setelah verifikasi LUNAS), dan panduan pengembangan lanjutan.',
  },
  {
    question: 'Apakah pendaftaran tanpa pembayaran sudah mengunci harga promo?',
    answer:
      'Tidak. Harga promo Early Bird Rp1.950.000 hanya berlaku bagi peserta yang menyelesaikan pembayaran paling lambat 17 Desember 2026 pukul 23.59 WIB. Jika pembayaran dilakukan setelah batas tersebut, sistem akan menerapkan harga normal Rp2.500.000.',
  },
  {
    question: 'Apakah peserta wajib membawa laptop sendiri?',
    answer:
      'Ya, peserta sangat disarankan membawa laptop pribadi beserta charger agar dapat langsung mempraktikkan setiap sesi pembuatan website dan aplikasi selama 3 hari pelatihan.',
  },
  {
    question: 'Apakah aplikasi yang dibuat bisa berjalan gratis selamanya tanpa biaya?',
    answer:
      'Tidak selalu. Sebagian layanan menyediakan kuota gratis untuk tahap belajar dan uji coba, namun untuk penggunaan profesional atau skala besar tetap dapat memerlukan biaya operasional seperti nama domain, hosting, database, atau layanan AI dari penyedia masing-masing. Semua hal ini akan dijelaskan secara transparan saat pelatihan.',
  },
  {
    question: 'Apakah pelatihan ini menjamin penghasilan tertentu setelah lulus?',
    answer:
      'SAKITA tidak menjanjikan penghasilan pasti. Keterampilan membuat aplikasi dan website dengan AI membuka banyak peluang produktivitas maupun usaha digital, namun hasil akhir sangat bergantung pada latihan, konsistensi, eksekusi, dan strategi masing-masing peserta.',
  },
  {
    question: 'Bagaimana cara mendaftar dan mengakses Komunitas SAKITA?',
    answer:
      'Klik tombol "Daftar Pelatihan Sekarang", isi formulir singkat, lakukan transfer ke rekening resmi yang tertera, lalu unggah bukti transfer. Setelah pembayaran diverifikasi dan berstatus LUNAS oleh admin, akses resmi Komunitas SAKITA akan otomatis terbuka pada halaman status pendaftaranmu.',
  },
];

export const ADDITIONAL_ADMIN_FAQ_QUESTIONS: string[] = [
  'Apakah peserta harus memiliki akun AI berbayar?',
  'Bagaimana ketentuan pembatalan atau pengalihan peserta?',
];

export const OFFICIAL_SAKITA_LOGO =
  '/assets/aistudio/Logo_Sekolah_AI_Kita_dengan_Ikon_Buku_1abe7621.png';

export const OFFICIAL_SAKITA_WHATSAPP = '0851-2163-4560';
export const OFFICIAL_SAKITA_WHATSAPP_RAW = '085121634560';
export const OFFICIAL_SAKITA_COMMUNITY_URL =
  'https://chat.whatsapp.com/JSmbDkfooS1EadYZ6ngfXx';
export const OFFICIAL_JAMBI_WA_MESSAGE =
  "Assalamu'alaikum, saya tertarik mengikuti SAKITA Intensive AI Bootcamp tanggal 28–30 Desember 2026 di Jambi. Mohon informasi pendaftarannya.";
export const OFFICIAL_PALEMBANG_WA_MESSAGE =
  "Assalamu'alaikum, saya tertarik mengikuti SAKITA Intensive AI Bootcamp Palembang tanggal 2–4 Februari 2027 di Hayo Hotel Palembang. Mohon informasi pendaftarannya.";

export const DEFAULT_PROGRAM: Program = {
  id: 'sakita-2026-batch-1',
  slug: 'kelas-intensif-ai-sekolah-pesantren-2026',
  name: 'SAKITA INTENSIVE AI BOOTCAMP',
  city: 'Jambi',
  batchLabel: 'SAKITA INTENSIVE AI BOOTCAMP · JAMBI',
  description:
    'Pelatihan praktik intensif 3 hari untuk membimbing siapa pun—dari pengusaha, guru, pegawai, mahasiswa hingga masyarakat umum—menciptakan aplikasi, website, dan landing page dengan AI tanpa harus bisa coding.',
  dateLabel: '28–30 Desember 2026',
  startDateIso: '2026-12-28T08:00:00+07:00',
  endDateIso: '2026-12-30T17:00:00+07:00',
  durationLabel: '3 Hari · 08.00–17.00 WIB',
  location: 'Hotel Grand Makmur Jambi',
  price: 2500000,
  quota: 30,
  confirmedCount: 0,
  reservedCount: 0,
  waitlistCount: 0,
  registrationSeq: 0,
  reservationHours: 48,
  projectCount: 10,
  targetRevenue: 75000000,
  status: 'open',
  isFeatured: true,
  category: 'Umum & Profesional',
  format: 'offline',
  eventType: 'Bootcamp Intensif',
  programType: 'offline_intensive_bootcamp',
  isFree: false,
  learningTrackId: 'sakita-ai-developer',
  mentorIds: ['ahmad-mahbubi-an', 'bunda-yasir'],
  packages: TRAINING_PACKAGE_LIST,
  daySchedules: INITIAL_JAMBI_DAY_SCHEDULES,
  promoConfig: DEFAULT_JAMBI_PROMO_CONFIG,
  facilities: INITIAL_FACILITIES,
  curriculum: INITIAL_PROJECTS,
  contactWhatsapp: OFFICIAL_SAKITA_WHATSAPP,
  whatsappMessage: OFFICIAL_JAMBI_WA_MESSAGE,
  seoTitle: 'SEKOLAH AI KITA | Pelatihan Membuat Aplikasi dan Website dengan AI Tanpa Coding',
  seoDescription:
    'Belajar membuat aplikasi, website dan landing page menggunakan AI bersama SEKOLAH AI KITA. Terbuka untuk pengusaha, guru, sekolah, pesantren, pegawai, mahasiswa dan masyarakat umum.',
};

export const DEFAULT_PALEMBANG_PROGRAM: Program = {
  id: PALEMBANG_PROGRAM_ID,
  slug: PALEMBANG_PROGRAM_SLUG,
  name: 'SAKITA INTENSIVE AI BOOTCAMP PALEMBANG 2027',
  city: 'Palembang, Sumatera Selatan',
  batchLabel: 'SAKITA INTENSIVE AI BOOTCAMP · PALEMBANG 2027',
  description:
    'Awali tahun 2027 dengan keterampilan baru. Kuasai AI untuk menciptakan aplikasi, website, landing page dan berbagai solusi digital untuk kebutuhan pribadi, pendidikan, pekerjaan, bisnis maupun peluang usaha baru.',
  dateLabel: '2–4 Februari 2027',
  startDateIso: '2027-02-02T08:00:00+07:00',
  endDateIso: '2027-02-04T17:00:00+07:00',
  durationLabel: '3 Hari (Selasa–Kamis) · 08.00–17.00 WIB',
  location: 'Hayo Hotel Palembang',
  price: 2500000,
  quota: 30,
  confirmedCount: 0,
  reservedCount: 0,
  waitlistCount: 0,
  registrationSeq: 0,
  reservationHours: 48,
  projectCount: 10,
  targetRevenue: 75000000,
  status: 'open',
  isFeatured: false,
  category: 'AI Application Development · Website & Landing Page',
  format: 'offline',
  eventType: 'Offline Intensive Bootcamp',
  programType: 'offline_intensive_bootcamp',
  isFree: false,
  learningTrackId: 'sakita-ai-developer',
  mentorIds: ['ahmad-mahbubi-an', 'bunda-yasir'],
  packages: [ACTIVE_PALEMBANG_PACKAGE],
  daySchedules: INITIAL_PALEMBANG_DAY_SCHEDULES,
  promoConfig: DEFAULT_PALEMBANG_PROMO_CONFIG,
  facilities: INITIAL_PALEMBANG_FACILITIES,
  curriculum: INITIAL_PROJECTS,
  headline: 'Apa Pun Profesimu, Kini Kamu Bisa\nMembuat Aplikasi Sendiri.',
  subheadline: 'Tanpa Harus Bisa Coding.',
  // Flyer lama (Januari) disembunyikan sementara sampai flyer revisi Februari 2027 diunggah admin
  bannerUrl: '',
  hotelGallery: [
    {
      url: '/assets/aistudio/unnamed_5fe76731.webp',
      caption: 'Tampak Depan Hayo Hotel Palembang — Lokasi Pelatihan SAKITA Palembang 2027',
    },
  ],
  whatsappGroupUrl: '',
  contactWhatsapp: OFFICIAL_SAKITA_WHATSAPP,
  whatsappMessage: OFFICIAL_PALEMBANG_WA_MESSAGE,
  fridayBreakNote: '',
  seoTitle: 'Pelatihan AI Palembang Februari 2027 | SAKITA Intensive AI Bootcamp',
  seoDescription:
    'Pelatihan membuat aplikasi, website dan landing page dengan AI tanpa harus bisa coding. Ikuti SAKITA Intensive AI Bootcamp tanggal 2–4 Februari 2027 di Hayo Hotel Palembang. Promo Rp1.950.000 hingga 15 Januari 2027.',
};

export const MERANGIN_FREE_CLASS_ID = 'sakita-merangin-free-zoom-des-2026';
export const MERANGIN_FREE_CLASS_SLUG = 'free-zoom-class-merangin-desember-2026';
export const MERANGIN_WA_GROUP_URL =
  'https://chat.whatsapp.com/D2J9VNHcvheDWHU2BM9g7p?s=cl&p=i&iam=2';

export const INITIAL_MERANGIN_CURRICULUM: ProjectItem[] = [
  {
    number: '01',
    icon: 'BookOpen',
    title: 'Mengenal potensi AI dalam pendidikan',
    description:
      'Memahami peran kecerdasan buatan untuk membantu efisiensi, layanan, dan inovasi di lingkungan sekolah serta pesantren.',
    benefit: 'Peserta melihat gambaran utuh peluang pemanfaatan AI yang aman dan relevan bagi lembaga pendidikan.',
  },
  {
    number: '02',
    icon: 'LayoutDashboard',
    title: 'Mengenal cara membuat aplikasi tanpa harus menguasai coding',
    description:
      'Pengenalan alur kerja merancang kebutuhan fitur hingga membentuk aplikasi digital dengan pendekatan ramah pemula.',
    benefit: 'Menghilangkan kekhawatiran teknis sehingga pendidik non-IT pun percaya diri memulai.',
  },
  {
    number: '03',
    icon: 'Sparkles',
    title: 'Demonstrasi pembuatan aplikasi menggunakan bantuan AI',
    description:
      'Sesi demonstrasi langsung bagaimana sebuah ide kebutuhan lembaga pendidikan diwujudkan menjadi tampilan aplikasi nyata.',
    benefit: 'Peserta menyaksikan sendiri proses pembuatan aplikasi secara praktis, mudah, dan terarah.',
  },
  {
    number: '04',
    icon: 'GraduationCap',
    title: 'Mengenal berbagai aplikasi yang dapat dikembangkan oleh sekolah dan pesantren',
    description:
      'Ulasan contoh sistem digital pendidikan mulai dari PPDB, keuangan/SPP, akademik, CBT, absensi, tahfizh, hingga dashboard pimpinan.',
    benefit: 'Membantu sekolah dan pesantren memetakan prioritas digitalisasi sesuai kebutuhan masing-masing.',
  },
  {
    number: '05',
    icon: 'Building2',
    title: 'Peluang membangun kemandirian digital lembaga pendidikan',
    description:
      'Bagaimana sekolah dan pesantren dapat merancang solusi digital internal secara mandiri tanpa selalu bergantung pada vendor luar.',
    benefit: 'Mendorong efisiensi biaya sekaligus kedaulatan sistem informasi di lembaga pendidikan.',
  },
  {
    number: '06',
    icon: 'Globe',
    title: 'Mengenal jalur pembelajaran pengembangan aplikasi dengan AI',
    description:
      'Pemetaan tahapan belajar terstruktur dari pengenalan dasar hingga mampu membangun dan mempublikasikan aplikasi secara mandiri.',
    benefit: 'Peserta mengetahui langkah lanjutan yang jelas setelah selesai mengikuti Free Zoom Class.',
  },
  {
    number: '07',
    icon: 'CalendarCheck',
    title: 'Diskusi dan tanya jawab',
    description:
      'Ruang dialog langsung untuk membahas tantangan digitalisasi di sekolah atau pesantren peserta di Kabupaten Merangin.',
    benefit: 'Peserta mendapatkan jawaban langsung sesuai kondisi nyata lembaga masing-masing.',
  },
];

export const INITIAL_MERANGIN_FAQS: FaqItem[] = [
  {
    question: 'Apakah kelas ini berbayar?',
    answer: 'Tidak. Free Zoom Class Merangin sepenuhnya gratis (Rp0).',
  },
  {
    question: 'Siapa yang dapat mengikuti kelas?',
    answer:
      'Guru, ustadz, ustadzah, kepala sekolah, pemilik sekolah, pimpinan pesantren, ketua yayasan, tenaga kependidikan, dan pengelola lembaga pendidikan di Kabupaten Merangin.',
  },
  {
    question: 'Apakah harus bisa coding?',
    answer:
      'Tidak. Kelas ini ramah bagi pemula dan dirancang khusus agar mudah dipahami tanpa latar belakang IT maupun pengalaman coding.',
  },
  {
    question: 'Bagaimana cara mendapatkan link Zoom?',
    answer:
      'Bergabunglah ke grup WhatsApp resmi peserta. Link Zoom Meeting dan informasi pelaksanaan akan dibagikan melalui grup tersebut.',
  },
  {
    question: 'Apakah peserta mendapatkan bonus?',
    answer:
      'Ya. Peserta yang mendaftar dan mengikuti Free Zoom Class mendapatkan bonus e-book "Bikin Aplikasi dalam Hitungan Menit" melalui mekanisme yang ditentukan admin.',
  },
  {
    question: 'Apakah kelas ini sama dengan pelatihan intensif SAKITA?',
    answer:
      'Tidak. Free Zoom Class merupakan kelas pengenalan dan demonstrasi. Pelatihan intensif (Bootcamp SAKITA) merupakan program pembelajaran tiga hari yang lebih mendalam dan berorientasi pada praktik langsung.',
  },
];

export const OFFICIAL_MERANGIN_POSTER_URL =
  '/assets/aistudio/Poster_Zoom_Class_Sekolah_AI_Kita_Merangin__2__9e0adcab.png';

export const OFFICIAL_MERANGIN_EBOOK_COVER_URL =
  '/assets/aistudio/ebook_cover_merangin_sakita.png';

export const DEFAULT_MERANGIN_FREE_CLASS: Program = {
  id: MERANGIN_FREE_CLASS_ID,
  slug: MERANGIN_FREE_CLASS_SLUG,
  name: 'MERANGIN SEKOLAH AI KITA (SAKITA)',
  city: 'Kabupaten Merangin, Provinsi Jambi',
  regionLabel: 'KHUSUS KABUPATEN MERANGIN',
  batchLabel: 'FREE ZOOM CLASS',
  theme: 'Saatnya Sekolah dan Pesantren Mandiri dalam Teknologi!',
  description:
    'Free Zoom Class khusus sekolah dan pesantren di Kabupaten Merangin untuk mengenal cara membuat aplikasi sendiri menggunakan bantuan AI secara praktis, mudah, dan terarah tanpa harus bisa coding.',
  dateLabel: 'Rabu, 9 Desember 2026',
  startDateIso: '2026-12-09T20:00:00+07:00',
  endDateIso: '2026-12-09T21:30:00+07:00',
  durationLabel: '20.00 WIB · Online via Zoom Meeting',
  freeTimeLabel: '20.00 WIB',
  location: 'Online melalui Zoom Meeting',
  price: 0,
  quota: 1000,
  showQuota: false,
  confirmedCount: 0,
  reservedCount: 0,
  waitlistCount: 0,
  registrationSeq: 0,
  reservationHours: 48,
  projectCount: 7,
  targetRevenue: 0,
  status: 'open',
  isFeatured: false,
  category: 'AI Application Development · AI Education',
  format: 'online',
  eventType: 'Free Zoom Class',
  programType: 'free_zoom_class',
  isFree: true,
  learningTrackId: 'sakita-ai-education',
  mentorIds: ['ahmad-mahbubi-an'],
  packages: [],
  daySchedules: [],
  facilities: [
    'Gratis biaya pendaftaran (Rp0)',
    'Sesi pengenalan & demonstrasi langsung via Zoom Meeting',
    'Ramah pemula tanpa harus bisa coding',
    'Bonus E-book Gratis: Bikin Aplikasi dalam Hitungan Menit',
    'Sesi diskusi dan tanya jawab khusus sekolah & pesantren Merangin',
  ],
  curriculum: INITIAL_MERANGIN_CURRICULUM,
  headline: 'Saatnya Sekolah dan Pesantren\ndi Kabupaten Merangin\nMandiri dalam Teknologi!',
  subheadline: 'Belajar Membuat Aplikasi Sendiri dengan AI, Tanpa Harus Bisa Coding.',
  bannerUrl: OFFICIAL_MERANGIN_POSTER_URL,
  hotelGallery: [],
  targetAudience: [
    { role: 'Guru', desc: 'Mengenal cara memanfaatkan AI untuk menghadirkan alat bantu pembelajaran dan administrasi kelas.' },
    { role: 'Ustadz dan Ustadzah', desc: 'Mendukung pembinaan, pemantauan tahfizh, dan pengelolaan kegiatan santri secara tertib.' },
    { role: 'Kepala Sekolah', desc: 'Memetakan kemandirian sistem digital sekolah agar pengelolaan akademik lebih rapi.' },
    { role: 'Pemilik Sekolah', desc: 'Melihat peluang efisiensi operasional dan penguatan daya saing digital lembaga.' },
    { role: 'Pimpinan Pesantren', desc: 'Merancang ekosistem digital pesantren sesuai kebutuhan khas kepesantrenan.' },
    { role: 'Ketua Yayasan', desc: 'Menentukan arah kemandirian teknologi lembaga pendidikan secara berkelanjutan.' },
    { role: 'Tenaga Kependidikan', desc: 'Mempermudah alur pendataan, absensi, surat-menyurat, dan layanan warga sekolah.' },
    { role: 'Pengelola Administrasi Pendidikan', desc: 'Mengenal sistem pencatatan PPDB, keuangan/SPP, dan arsip digital lembaga.' },
  ],
  freeTargetAudience:
    'Khusus sekolah dan pesantren di Kabupaten Merangin (Guru, Ustadz/Ustadzah, Kepala Sekolah, Pemilik Sekolah, Pimpinan Pesantren, Ketua Yayasan, Tenaga Kependidikan & Pengelola Administrasi Pendidikan).',
  freeRedirectMode: 'whatsapp',
  freeRedirectUrl: MERANGIN_WA_GROUP_URL,
  whatsappGroupUrl: MERANGIN_WA_GROUP_URL,
  freeAccessNote:
    'Silakan bergabung ke grup WhatsApp resmi peserta. Link Zoom Meeting dan informasi pelaksanaan akan dibagikan melalui grup tersebut.',
  freeMarketingNarrative: [
    'Para Tuan Guru, Ustadz dan Ustadzah yang kami hormati.',
    'Di tengah pesatnya perkembangan teknologi, sudah saatnya sekolah dan pesantren tidak hanya menjadi pengguna teknologi, tetapi juga mampu menciptakan teknologi sendiri.',
    'Bayangkan jika lembaga pendidikan kita mampu membuat aplikasi sesuai kebutuhan masing-masing, tanpa harus menguasai bahasa pemrograman atau coding.',
    'Sekolah dan pesantren dapat mulai mengembangkan sistem digital sendiri untuk membantu pengelolaan pendidikan, administrasi, keuangan dan berbagai kebutuhan lembaga.',
    'Untuk itulah SEKOLAH AI KITA (SAKITA) hadir melalui Free Zoom Class khusus sekolah dan pesantren di Kabupaten Merangin.',
    'Melalui kelas gratis ini, peserta akan diperkenalkan dengan cara membuat aplikasi menggunakan bantuan AI secara praktis, mudah dan terarah.',
    'Mari bersama-sama membangun kemandirian digital sekolah dan pesantren.',
    'Dari Pengguna Teknologi Menjadi Pencipta Teknologi.',
  ],
  freeSyllabusNote:
    'Catatan: Free Zoom Class ini merupakan kelas pengenalan dan demonstrasi, bukan pelatihan intensif tiga hari seperti Bootcamp SAKITA.',
  freeExampleApps: [
    'Aplikasi PPDB Online',
    'Aplikasi Keuangan dan SPP',
    'Aplikasi Akademik',
    'Aplikasi Ujian Online (CBT)',
    'Aplikasi Absensi Digital',
    'Aplikasi Tahfizh',
    'Aplikasi Adab dan Ibadah Santri',
    'Aplikasi Manajemen Asrama',
    'Dashboard Pimpinan',
    'Website Sekolah dan Pesantren',
  ],
  freeBonusTitle: 'BIKIN APLIKASI DALAM HITUNGAN MENIT',
  freeBonusSubtitle: 'E-book Panduan Praktis untuk Pemula.',
  freeBonusPoints: [
    'Panduan membuat aplikasi dari nol.',
    'Teknik menyusun prompt yang efektif.',
    'Panduan mempublikasikan aplikasi.',
    'Pengenalan database dan login.',
    '12 ide aplikasi dan contoh perintah.',
  ],
  freeBonusAuthor: 'Ahmad Mahbubi AN, S.H., M.Pd. — Praktisi AI dan Founder SEKOLAH AI KITA',
  freeBonusCoverUrl: OFFICIAL_MERANGIN_EBOOK_COVER_URL,
  freeBonusNote: 'Daftar dan ikuti Free Zoom Class untuk mendapatkan bonus e-book gratis.',
  freeZoomPrivateUrl: '',
  freeFaqs: INITIAL_MERANGIN_FAQS,
  contactWhatsapp: OFFICIAL_SAKITA_WHATSAPP,
  whatsappMessage:
    "Assalamu'alaikum Admin SAKITA, saya ingin mendapatkan informasi Free Zoom Class Merangin (Rabu, 9 Desember 2026 pukul 20.00 WIB).",
  seoTitle: 'Free Zoom Class Merangin | SEKOLAH AI KITA',
  seoDescription:
    'Ikuti Free Zoom Class SEKOLAH AI KITA khusus sekolah dan pesantren Kabupaten Merangin. Belajar mengenal cara membuat aplikasi dengan AI tanpa coding. Gratis dan bonus e-book.',
};

export const OFFICIAL_HOTEL_GALLERY: HotelPhotoItem[] = [
  {
    url: '/assets/aistudio/PHOTO-2026-11-19-10-50-09_acd15e60.jpg',
    caption: 'Ruang Pelatihan Utama — Hotel Grand Makmur Jambi',
  },
  {
    url: '/assets/aistudio/87efc704f682a14b2d84e2e0972ae18e_944e7013.jpg',
    caption: 'Restoran & Area Makan Siang Peserta — Hotel Grand Makmur Jambi',
  },
  {
    url: '/assets/aistudio/0222o12000mwfyd963445_W_750_1624_R5_21faca3c.jpg',
    caption: 'Area Lingkungan & Fasilitas Hotel Grand Makmur Jambi',
  },
];

export const DEFAULT_WEBSITE_SETTINGS: WebsiteSettings = {
  brandName: 'SAKITA',
  brandSubtitle: 'SEKOLAH AI KITA',
  tagline: 'Belajar. Berkarya. Menghasilkan.',
  logoUrl: OFFICIAL_SAKITA_LOGO,
  heroEyebrow: 'SAKITA INTENSIVE AI BOOTCAMP · JAMBI',
  heroHeadline: 'Apa Pun Profesimu, Kini Kamu Bisa Membuat Aplikasi Sendiri.',
  heroSubheadline: 'Tanpa Harus Bisa Coding.',
  heroDescription:
    'Kuasai AI untuk menciptakan aplikasi, website, landing page dan berbagai solusi digital untuk kebutuhan pribadi, pendidikan, pekerjaan, bisnis maupun peluang usaha baru.',
  bannerUrl: '',
  whatsappNumber: OFFICIAL_SAKITA_WHATSAPP,
  contactEmail: '',
  privacyPolicy:
    'Sekolah AI Kita (SAKITA) menghormati privasi data setiap calon peserta. Data biodata, kontak WhatsApp, email, profesi, informasi usaha/instansi (opsional), dan bukti pembayaran yang kamu kirimkan hanya digunakan untuk keperluan administrasi pendaftaran, verifikasi pembayaran, komunikasi persiapan pelatihan, serta penerbitan e-tiket dan sertifikat pelatihan.\n\nData peserta disimpan dengan akses terbatas khusus administrator berwenang dan tidak diperjualbelikan atau dibagikan kepada pihak ketiga tanpa persetujuan peserta. Bukti transfer disimpan secara privat dan tunduk pada kebijakan retensi data internal setelah program selesai.',
  termsConditions:
    '1. Pendaftaran tercatat setelah peserta melengkapi formulir dan memperoleh nomor registrasi resmi SAKITA.\n2. Harga promo Early Bird Rp1.950.000 berlaku bagi peserta yang menyelesaikan pembayaran paling lambat 17 Desember 2026 pukul 23.59 WIB. Pendaftaran tanpa pembayaran tidak mengunci harga promo.\n3. Mulai 18 Desember 2026 pukul 00.00 WIB berlaku harga normal Rp2.500.000.\n4. Biaya pelatihan tidak termasuk penginapan hotel. Akomodasi diatur secara mandiri oleh peserta.\n5. Status peserta berubah menjadi LUNAS hanya setelah bukti transfer diverifikasi resmi oleh administrator SAKITA.\n6. Peserta disarankan membawa laptop pribadi selama 3 hari pelatihan (28–30 Desember 2026, 08.00–17.00 WIB).\n7. Sepuluh proyek digital merupakan target praktik dan eksplorasi agar peserta menguasai alur pengembangan mandiri. Penggunaan lanjutan dapat memerlukan biaya domain, hosting, database, atau layanan AI dari penyedia terkait. SAKITA tidak menjanjikan penghasilan pasti.',
  mentor: {
    enabled: false,
    name: '',
    role: '',
    photoUrl: '',
    experience: '',
    bio: '',
  },
  hotelGallery: OFFICIAL_HOTEL_GALLERY,
  projects: INITIAL_PROJECTS,
  facilities: INITIAL_FACILITIES,
  faqs: INITIAL_FAQS,
};

export const DEFAULT_BANK_SETTINGS: BankSettings = {
  isConfigured: false,
  bankName: '',
  accountNumber: '',
  accountHolder: '',
  transferInstructions:
    'Silakan lakukan transfer sesuai nominal biaya pelatihan ke rekening di atas, lalu simpan bukti transfer untuk diunggah pada langkah berikutnya.',
};

export const DEFAULT_COMMUNITY_SETTINGS: CommunitySettings = {
  communityName: 'Komunitas Sekolah AI Kita (SAKITA)',
  whatsappInviteUrl: OFFICIAL_SAKITA_COMMUNITY_URL,
  description:
    'Bergabunglah dengan Komunitas Sekolah AI Kita untuk mendapatkan informasi persiapan pelatihan, berdiskusi, dan terhubung dengan peserta lainnya.',
  isActive: true,
};

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  adminEmail: 'ahmadmahbubi@gmail.com',
  adminWhatsapp: OFFICIAL_SAKITA_WHATSAPP_RAW,
  participantEmailSubject: 'Pendaftaran Berhasil - Sekolah AI Kita',
  participantEmailTemplate:
    'Halo {{nama}},\n\nTerima kasih telah mendaftar di Sekolah AI Kita (SAKITA).\nNomor Registrasi: {{registrasi}}\nProgram: {{program}}\nPaket Pilihan: {{paket}} ({{penginapan}})\nNominal: {{nominal}}\nStatus Pembayaran: Menunggu Verifikasi\n\nTim admin kami akan segera memverifikasi bukti pembayaran Anda. Setelah status pembayaran Anda terverifikasi LUNAS oleh admin, akses resmi Komunitas Sekolah AI Kita akan otomatis terbuka pada halaman status pendaftaran Anda.',
  adminEmailSubject: 'Bukti Transfer Masuk — Perlu Verifikasi SAKITA',
  adminEmailTemplate:
    'Peserta baru telah mengunggah bukti transfer dan menunggu verifikasi Anda.\n\nNomor Registrasi: {{registrasi}}\nNama Peserta: {{nama}}\nLembaga: {{lembaga}} ({{jabatan}})\nProgram: {{program}}\nPaket: {{paket}} ({{penginapan}})\nPengirim: {{pengirim}} ({{bank}})\nTanggal Transfer: {{tanggal_transfer}}\nNominal: {{nominal}}\nStatus: Menunggu Verifikasi\n\nSegera verifikasi di Dashboard Admin:\n{{dashboard}}',
  adminWhatsappTemplate:
    '*BUKTI TRANSFER MASUK — SAKITA*\n\nNo. Reg: {{registrasi}}\nPeserta: {{nama}}\nLembaga: {{lembaga}}\nProgram: {{program}}\nPaket: {{paket}} ({{penginapan}})\nPengirim: {{pengirim}} ({{bank}})\nNominal: {{nominal}}\nStatus: Menunggu Verifikasi\n\nSilakan cek & verifikasi di Dashboard Admin:\n{{dashboard}}',
  verifiedEmailSubject: 'Pembayaran Terverifikasi (LUNAS) - Sekolah AI Kita',
  verifiedEmailTemplate:
    'Halo {{nama}},\n\nPembayaran Anda untuk program {{program}} ({{paket}} — {{penginapan}}) dengan nomor registrasi {{registrasi}} telah diverifikasi dan berstatus LUNAS.\n\nJadwal: {{tanggal}}\nLokasi: {{lokasi}}\n\nAkses Resmi Komunitas Sekolah AI Kita:\n{{komunitas}}\n\nInformasi persiapan pelatihan akan terus kami sampaikan melalui Komunitas Sekolah AI Kita.',
};

export const DEFAULT_TRAINER_SECTION_ORDER: TrainerSectionKey[] = [
  'expertise',
  'background',
  'tools',
  'portfolio',
  'whyLearn',
  'statement',
  'slogan',
  'cta',
];

export const DEFAULT_TRAINER_SECTION_VISIBILITY: TrainerSectionVisibility = {
  expertise: true,
  background: true,
  tools: true,
  portfolio: true,
  whyLearn: true,
  statement: true,
  slogan: true,
  cta: true,
};

export const OFFICIAL_PRIMARY_TRAINER_PHOTO =
  '/assets/aistudio/AHMAD_MAHBUBI._AN_3c173a30.jpg';

export const DEFAULT_PRIMARY_TRAINER: TrainerProfile = {
  id: 'ahmad-mahbubi-an',
  isPrimary: true,
  isPublished: true,
  displayOrder: 1,
  eyebrow: 'KENALI MENTOR SAKITA',
  sectionSubtitle: 'Belajar Langsung Bersama Praktisi AI',
  roleBadge: 'FOUNDER & LEAD MENTOR',
  fullName: 'AHMAD MAHBUBI AN, S.H., M.Pd.',
  titlePrimary: 'Founder & Lead Mentor',
  titleSecondary: 'Ustadz, Pendidik & Praktisi AI',
  pillarsLabel: 'Education • Technology • Innovation',
  photoUrl: OFFICIAL_PRIMARY_TRAINER_PHOTO,
  headline: 'Dari Dunia Pendidikan Menuju Inovasi Digital.',
  subheadline:
    'Mengintegrasikan pengalaman dunia pendidikan, kepemimpinan, dan kecerdasan buatan untuk menciptakan solusi digital yang nyata dan membuka peluang baru di era AI.',
  bio: 'Ahmad Mahbubi AN, S.H., M.Pd. merupakan seorang praktisi pendidikan, pimpinan pesantren, advokat, penulis, dan motivator yang mendalami Artificial Intelligence (AI) serta penerapannya dalam pengembangan aplikasi digital, transformasi pendidikan, dan inovasi bisnis.\n\nPengalaman langsung dalam memimpin dan mengelola lembaga pendidikan mendorongnya untuk mempelajari berbagai teknologi kecerdasan buatan dan mengembangkan solusi digital guna menjawab kebutuhan nyata dunia pendidikan.\n\nDengan pendekatan pembelajaran berbasis praktik, ia memanfaatkan teknologi AI untuk membangun aplikasi, mengembangkan sistem informasi, menciptakan konten digital, serta mengeksplorasi berbagai peluang usaha berbasis teknologi.\n\nMelalui Sekolah AI Kita (SAKITA), ia berkomitmen membantu para guru, kepala sekolah, pimpinan pesantren, pengusaha, dan masyarakat umum agar tidak hanya menjadi pengguna teknologi, tetapi juga mampu menjadi pencipta solusi digital dengan bantuan AI, tanpa harus memiliki latar belakang sebagai programmer.',
  expertiseTitle: 'Areas of Expertise',
  expertiseSubtitle: 'Kompetensi dan Bidang Keahlian',
  expertise: [
    {
      id: 'exp-1',
      icon: 'Cpu',
      title: 'Artificial Intelligence & Generative AI',
      description: 'Pemanfaatan kecerdasan buatan untuk produktivitas, kreativitas, dan inovasi.',
    },
    {
      id: 'exp-2',
      icon: 'Layers',
      title: 'AI-Assisted Application Development',
      description: 'Pengembangan aplikasi digital dengan bantuan teknologi AI.',
    },
    {
      id: 'exp-3',
      icon: 'Terminal',
      title: 'Prompt Engineering',
      description: 'Teknik menyusun instruksi yang efektif untuk mengoptimalkan kemampuan AI.',
    },
    {
      id: 'exp-4',
      icon: 'Blocks',
      title: 'No-Code & AI-Assisted Development',
      description: 'Pengembangan website dan aplikasi tanpa harus menguasai coding secara mendalam.',
    },
    {
      id: 'exp-5',
      icon: 'GraduationCap',
      title: 'Digital Transformation in Education',
      description: 'Digitalisasi sistem pengelolaan sekolah dan pesantren.',
    },
    {
      id: 'exp-6',
      icon: 'Clapperboard',
      title: 'AI Content Creation',
      description: 'Pembuatan konten visual, video, audio, dan materi digital dengan bantuan AI.',
    },
    {
      id: 'exp-7',
      icon: 'Briefcase',
      title: 'AI for Business & Entrepreneurship',
      description: 'Pemanfaatan AI untuk menciptakan produk, jasa, dan peluang usaha.',
    },
    {
      id: 'exp-8',
      icon: 'Compass',
      title: 'Educational Leadership & Management',
      description: 'Kepemimpinan dan pengelolaan lembaga pendidikan.',
    },
  ],
  backgroundTitle: 'Professional Background',
  backgroundSubtitle: 'Riwayat Aktivitas & Peran Profesional',
  background: [
    'Founder Sekolah AI Kita (SAKITA)',
    'Praktisi AI & Pengembang Aplikasi Digital',
    'Pimpinan Pondok Qur’an Para Sahabat',
    'Ketua Yayasan Para Sahabat',
    'Advokat & Konsultan Hukum',
    'Pengajar Al-Qur’an',
    'Penulis & Motivator',
    'Mahasiswa Doktoral (S3) Pendidikan Agama Islam — UNISSULA',
  ],
  toolsTitle: 'Powered by Modern AI Technologies',
  toolsDisclaimer:
    'Platform teknologi AI modern yang dipelajari dan digunakan dalam praktik pengembangan aplikasi. SAKITA merupakan lembaga pelatihan independen dan tidak berafiliasi resmi dengan perusahaan pemilik platform tersebut.',
  tools: ['ChatGPT', 'Google Gemini', 'Google AI Studio', 'Lovable', 'Google Flow', 'Vercel'],
  portfolioTitle: 'From Knowledge to Real Innovation',
  portfolioSubtitle: 'Bukan Sekadar Teori, tetapi Karya Nyata.',
  portfolio: [],
  whyLearnTitle: 'Belajar dari Praktisi yang Memahami Kebutuhan Anda',
  whyLearnPoints: [
    'Memahami kebutuhan nyata sekolah dan pesantren.',
    'Berpengalaman dalam pengelolaan lembaga pendidikan.',
    'Menggunakan pendekatan pembelajaran berbasis praktik.',
    'Mengajarkan pembuatan aplikasi dengan bantuan AI tanpa harus menguasai coding secara mendalam.',
    'Membuka wawasan tentang peluang usaha dari keterampilan AI.',
  ],
  whyLearnNarrative:
    'Anda tidak hanya akan belajar bagaimana menggunakan AI, tetapi juga bagaimana memanfaatkannya untuk menciptakan aplikasi, menyelesaikan persoalan nyata, meningkatkan produktivitas, dan membuka peluang penghasilan.',
  personalStatement:
    'Di era kecerdasan buatan, kita tidak harus menjadi seorang programmer untuk mulai menciptakan teknologi. Dengan ilmu, kreativitas, dan kemampuan memanfaatkan AI, kita dapat membangun solusi, memberikan manfaat, dan membuka peluang baru.',
  personalStatementAuthor: 'Ahmad Mahbubi AN, S.H., M.Pd.',
  sloganLines: [
    'Berakar pada Nilai.',
    'Bertumbuh dengan Ilmu.',
    'Melangkah dengan Teknologi.',
  ],
  sloganEnglish: 'Rooted in Values. Powered by Innovation.',
  ctaHeadline:
    'Saatnya Anda Tidak Hanya Menjadi Pengguna AI, tetapi Menjadi Pencipta Solusi dengan AI.',
  ctaSubheadline:
    'Belajar langsung bersama praktisi pendidikan dan teknologi melalui pelatihan intensif berbasis proyek nyata.',
  ctaButtonLabel: 'BELAJAR LANGSUNG BERSAMA PEMATERI',
  sectionVisibility: DEFAULT_TRAINER_SECTION_VISIBILITY,
  sectionOrder: DEFAULT_TRAINER_SECTION_ORDER,
};

export const DEFAULT_SECOND_TRAINER: TrainerProfile = {
  id: 'bunda-yasir',
  isPrimary: false,
  isPublished: true,
  displayOrder: 2,
  eyebrow: 'KENALI MENTOR SAKITA',
  sectionSubtitle: 'Belajar Langsung Bersama Praktisi AI',
  roleBadge: 'AI MENTOR & PRACTITIONER',
  fullName: 'BUNDA YASIR, S.Kom.',
  titlePrimary: 'AI Mentor & Practitioner',
  titleSecondary: 'Praktisi AI dengan latar belakang pendidikan komputer.',
  pillarsLabel: 'Artificial Intelligence • Pendidikan Komputer • Solusi Digital',
  photoUrl: '',
  headline: 'Pemanfaatan Teknologi AI untuk Pengembangan Aplikasi dan Solusi Digital.',
  subheadline: 'Praktisi AI dengan latar belakang pendidikan komputer.',
  bio: 'Berlatar belakang pendidikan komputer dan merupakan praktisi AI yang berfokus pada pemanfaatan teknologi AI dalam pengembangan aplikasi dan solusi digital.',
  expertiseTitle: 'Areas of Expertise',
  expertiseSubtitle: 'Bidang Fokus',
  expertise: [],
  backgroundTitle: 'Professional Background',
  backgroundSubtitle: 'Latar Belakang',
  background: [],
  toolsTitle: 'Powered by Modern AI Technologies',
  toolsDisclaimer: '',
  tools: [],
  portfolioTitle: 'Portofolio Karya',
  portfolioSubtitle: 'Karya Nyata',
  portfolio: [],
  whyLearnTitle: 'Belajar Langsung Bersama Praktisi AI',
  whyLearnPoints: [],
  whyLearnNarrative: '',
  personalStatement: '',
  personalStatementAuthor: 'Bunda Yasir, S.Kom.',
  sloganLines: [],
  sloganEnglish: '',
  ctaHeadline: 'Belajar Langsung Bersama Mentor SAKITA',
  ctaSubheadline:
    'Ikuti pelatihan praktik intensif membangun aplikasi dan solusi digital berbasis AI bersama para praktisi SAKITA.',
  ctaButtonLabel: 'DAFTAR PELATIHAN SAKITA',
  sectionVisibility: {
    expertise: false,
    background: false,
    tools: false,
    portfolio: false,
    whyLearn: false,
    statement: false,
    slogan: false,
    cta: true,
  },
  sectionOrder: DEFAULT_TRAINER_SECTION_ORDER,
};

export const BLANK_TRAINER_BASE: TrainerProfile = {
  id: 'mentor-baru',
  isPrimary: false,
  isPublished: false,
  displayOrder: 99,
  eyebrow: 'KENALI MENTOR SAKITA',
  sectionSubtitle: 'Belajar Langsung Bersama Praktisi AI',
  roleBadge: 'MENTOR SAKITA',
  fullName: '',
  titlePrimary: '',
  titleSecondary: '',
  pillarsLabel: '',
  photoUrl: '',
  headline: '',
  subheadline: '',
  bio: '',
  expertiseTitle: 'Areas of Expertise',
  expertiseSubtitle: 'Kompetensi dan Bidang Keahlian',
  expertise: [],
  backgroundTitle: 'Professional Background',
  backgroundSubtitle: 'Riwayat Aktivitas & Peran Profesional',
  background: [],
  toolsTitle: 'Powered by Modern AI Technologies',
  toolsDisclaimer: '',
  tools: [],
  portfolioTitle: 'Portofolio Karya',
  portfolioSubtitle: 'Karya Nyata',
  portfolio: [],
  whyLearnTitle: 'Belajar Langsung Bersama Mentor SAKITA',
  whyLearnPoints: [],
  whyLearnNarrative: '',
  personalStatement: '',
  personalStatementAuthor: '',
  sloganLines: [],
  sloganEnglish: '',
  ctaHeadline: 'Belajar Langsung Bersama Mentor SAKITA',
  ctaSubheadline:
    'Ikuti pelatihan praktik intensif membangun aplikasi dan solusi digital berbasis AI bersama para praktisi SAKITA.',
  ctaButtonLabel: 'DAFTAR PELATIHAN SAKITA',
  sectionVisibility: {
    expertise: true,
    background: true,
    tools: true,
    portfolio: true,
    whyLearn: true,
    statement: true,
    slogan: true,
    cta: true,
  },
  sectionOrder: DEFAULT_TRAINER_SECTION_ORDER,
};

export const DEFAULT_TRAINERS: TrainerProfile[] = [
  DEFAULT_PRIMARY_TRAINER,
  DEFAULT_SECOND_TRAINER,
];

export const DEMO_APP_STATUS_META: Record<
  DemoAppStatus,
  { label: string; shortLabel: string; tone: 'emerald' | 'amber' | 'slate' }
> = {
  demo_tersedia: {
    label: 'Demo Tersedia',
    shortLabel: 'Demo Tersedia',
    tone: 'emerald',
  },
  dalam_pengembangan: {
    label: 'Dalam Pengembangan',
    shortLabel: 'Dalam Pengembangan',
    tone: 'amber',
  },
  segera_hadir: {
    label: 'Segera Hadir',
    shortLabel: 'Segera Hadir',
    tone: 'slate',
  },
};

export const DEFAULT_DEMO_APPS: DemoAppItem[] = [
  {
    id: 'sakita-ppdb',
    orderNumber: 1,
    name: 'SAKITA PPDB',
    subtitle: 'Smart Admission System',
    category: 'Penerimaan Peserta Didik Baru',
    description:
      'Sistem penerimaan peserta didik dan santri baru secara digital: pendaftaran online, verifikasi berkas, seleksi, hingga pengumuman kelulusan.',
    features: [
      'Pendaftaran online',
      'Dashboard administrator',
      'Verifikasi berkas',
      'Seleksi dan wawancara',
      'Pengumuman kelulusan',
      'Laporan penerimaan siswa',
    ],
    icon: 'UserPlus',
    status: 'demo_tersedia',
    demoUrl: 'https://demo-ppdb-sakita-bxjm.vercel.app/',
    screenshotUrl: '/assets/demo-previews/sakita-ppdb.png',
    domain: 'demo-ppdb-sakita-bxjm.vercel.app',
    pageTitle: 'SAKITA PPDB — Smart Admission System',
    metaDescription: 'Pendaftaran Lebih Mudah, Pengelolaan Lebih Profesional.',
    screenshotSource: 'static',
    isVisible: true,
  },
  {
    id: 'sakita-finance',
    orderNumber: 2,
    name: 'SAKITA FINANCE',
    subtitle: 'Smart School Financial Management System',
    category: 'Keuangan & SPP Otomatis',
    description:
      'Sistem pengelolaan keuangan sekolah dan pesantren untuk tagihan SPP, pembayaran, tunggakan, pemasukan, pengeluaran, penggajian, dan laporan real-time.',
    features: [
      'Tagihan SPP otomatis',
      'Pembayaran dan cicilan',
      'Monitoring tunggakan',
      'Kuitansi digital',
      'Penggajian guru dan karyawan',
      'Dashboard laporan keuangan',
    ],
    icon: 'Wallet',
    status: 'demo_tersedia',
    demoUrl: 'https://demo-app-keuangan-sakita.vercel.app/',
    screenshotUrl: '/assets/demo-previews/sakita-finance.png',
    domain: 'demo-app-keuangan-sakita.vercel.app',
    pageTitle: 'SAKITA FINANCE — Smart School Financial Management System',
    metaDescription: 'Kelola Keuangan Lebih Mudah, Transparan, dan Terintegrasi.',
    screenshotSource: 'static',
    isVisible: true,
  },
  {
    id: 'sakita-academic',
    orderNumber: 3,
    name: 'SAKITA ACADEMIC',
    subtitle: 'Smart Academic Management System',
    category: 'Manajemen Akademik',
    description:
      'Kelola pembelajaran, data kelas, nilai, rapor, jadwal pelajaran, dan perkembangan karakter siswa atau santri dalam satu platform digital.',
    features: [
      'Data siswa & rombongan belajar',
      'Jadwal pelajaran terintegrasi',
      'Input nilai & evaluasi guru',
      'Rapor digital siap cetak',
    ],
    icon: 'BookOpen',
    status: 'demo_tersedia',
    demoUrl: 'https://demo-app-sakita-akademik.vercel.app/',
    screenshotUrl: '/assets/demo-previews/sakita-academic.png',
    domain: 'demo-app-sakita-akademik.vercel.app',
    pageTitle: 'SAKITA ACADEMIC — Smart Academic Management System',
    metaDescription:
      'Kelola pembelajaran, nilai, rapor, jadwal, dan perkembangan karakter siswa dalam satu platform digital.',
    screenshotSource: 'static',
    isVisible: true,
  },
  {
    id: 'sakita-cbt',
    orderNumber: 4,
    name: 'SAKITA CBT',
    subtitle: 'Smart Computer Based Test & Assessment System',
    category: 'Ujian & Evaluasi Digital',
    description:
      'Platform ujian berbasis komputer dan smartphone untuk mengelola bank soal, menyelenggarakan ujian berbatas waktu, koreksi otomatis, dan analisis hasil.',
    features: [
      'Bank soal & acak soal',
      'Simulasi ujian berbatas waktu',
      'Koreksi & rekap nilai otomatis',
      'Dashboard administrator & pengawas',
    ],
    icon: 'ClipboardCheck',
    status: 'demo_tersedia',
    demoUrl: 'https://demo-app-sakita-cbt.vercel.app/',
    screenshotUrl: '/assets/demo-previews/sakita-cbt.png',
    domain: 'demo-app-sakita-cbt.vercel.app',
    pageTitle: 'SAKITA CBT — Smart Computer Based Test & Assessment System',
    metaDescription:
      'Kelola bank soal, selenggarakan ujian, koreksi jawaban, dan analisis hasil secara lebih mudah dan efisien.',
    screenshotSource: 'static',
    isVisible: true,
  },
  {
    id: 'sakita-pos',
    orderNumber: 5,
    name: 'SAKITA POS',
    subtitle: 'Smart Point of Sale & Business Management System',
    category: 'Bisnis & UMKM',
    description:
      'Aplikasi kasir digital profesional untuk UMKM, warung makan, restoran, kedai kopi dan kantin, dengan pengelolaan transaksi, pesanan dapur, stok bahan baku, HPP, struk digital dan laporan keuangan.',
    features: [
      'Kasir & transaksi digital',
      'Pesanan dapur terintegrasi',
      'Stok bahan baku & HPP',
      'Struk digital & laporan keuangan',
    ],
    icon: 'Store',
    status: 'demo_tersedia',
    demoUrl: 'https://demo-app-kasir-sakita.vercel.app/',
    screenshotUrl: '/assets/demo-previews/sakita-pos.png',
    domain: 'demo-app-kasir-sakita.vercel.app',
    pageTitle: 'SAKITA POS | Smart Point of Sale',
    metaDescription:
      'Demo aplikasi kasir digital untuk UMKM, warung makan, restoran dan kedai kopi dengan sistem penjualan, stok, dapur dan laporan keuangan.',
    ogTitle: 'SAKITA POS | Smart Point of Sale',
    ogDescription:
      'Demo aplikasi kasir digital untuk UMKM, warung makan, restoran dan kedai kopi dengan sistem penjualan, stok, dapur dan laporan keuangan.',
    ogImageUrl:
      'https://demo-app-kasir-sakita.vercel.app/assets/hero_kedai_nusantara_1795918184839-ZlrTk4J-.jpg',
    faviconUrl: 'https://demo-app-kasir-sakita.vercel.app/favicon.svg',
    screenshotSource: 'auto_thumio',
    isVisible: true,
  },
  {
    id: 'sakita-smart-desa',
    orderNumber: 6,
    name: 'SAKITA SMART DESA',
    subtitle: 'Smart Village Administration & Public Service System',
    category: 'Pemerintahan & Pelayanan Publik',
    description:
      'Solusi digital untuk membantu pemerintah desa dalam pengelolaan administrasi kependudukan, pembuatan surat, pelayanan masyarakat, pengarsipan dokumen dan monitoring administrasi desa secara terintegrasi.',
    features: [
      'Administrasi kependudukan & KK',
      'Pembuatan 25 jenis surat otomatis',
      'Portal pelayanan masyarakat',
      'Pengarsipan & monitoring administrasi desa',
    ],
    icon: 'Landmark',
    status: 'demo_tersedia',
    demoUrl: 'https://demo-app-sakita-smart-desa.vercel.app/',
    screenshotUrl: '/assets/demo-previews/sakita-smart-desa.png',
    domain: 'demo-app-sakita-smart-desa.vercel.app',
    pageTitle: 'SAKITA SMART DESA — Sistem Informasi dan Pelayanan Digital Desa',
    metaDescription:
      'Sistem Informasi dan Pelayanan Digital Desa oleh Sekolah AI Kita (SAKITA). Kelola data penduduk, generator 25 surat otomatis, arsip digital, dan portal masyarakat dalam satu platform.',
    ogTitle: 'SAKITA SMART DESA — Sistem Informasi dan Pelayanan Digital Desa',
    ogDescription:
      'Desa Cerdas, Pelayanan Berkualitas. Demo komersial aplikasi administrasi dan pelayanan publik desa oleh Sekolah AI Kita (SAKITA).',
    faviconUrl: 'https://demo-app-sakita-smart-desa.vercel.app/favicon.ico',
    screenshotSource: 'auto_microlink',
    isVisible: true,
  },
];


