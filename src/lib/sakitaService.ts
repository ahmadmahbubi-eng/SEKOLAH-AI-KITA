import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  ADDITIONAL_ADMIN_FAQ_QUESTIONS,
  BLANK_TRAINER_BASE,
  DEFAULT_BANK_SETTINGS,
  DEFAULT_COMMUNITY_SETTINGS,
  DEFAULT_DEMO_APPS,
  DEFAULT_MERANGIN_FREE_CLASS,
  DEFAULT_NOTIFICATION_SETTINGS,
  DEFAULT_PALEMBANG_PROGRAM,
  DEFAULT_PRIMARY_TRAINER,
  DEFAULT_PROGRAM,
  DEFAULT_SECOND_TRAINER,
  DEFAULT_TRAINER_SECTION_ORDER,
  DEFAULT_TRAINER_SECTION_VISIBILITY,
  DEFAULT_TRAINERS,
  DEFAULT_WEBSITE_SETTINGS,
  getProgramPackages,
  getTrainingPackageByCode,
  isLegacyFlagshipPackages,
  isValidTrainingPackageCode,
  MERANGIN_FREE_CLASS_ID,
  MERANGIN_FREE_CLASS_SLUG,
  OFFICIAL_HOTEL_GALLERY,
  OFFICIAL_PRIMARY_TRAINER_PHOTO,
} from './defaults';
import {
  DEFAULT_AI_TOOLS,
  DEFAULT_INSTITUTION_PROFILE,
  DEFAULT_LEARNING_TRACKS,
} from './institutionalDefaults';
import type {
  AdminUserRecord,
  AiToolCategory,
  AiToolItem,
  BankSettings,
  CommunitySettings,
  DemoAppItem,
  DemoAppStatus,
  DemoScreenshotSource,
  FaqItem,
  FreeClassRegistration,
  FreeRedirectMode,
  InstitutionProfile,
  LearningTrack,
  NotificationLog,
  NotificationSettings,
  Payment,
  Program,
  ProgramType,
  Registration,
  RegistrationTicket,
  SmartPreviewResult,
  TrainerProfile,
  TrainerSectionKey,
  TrainingPackageCode,
  WebsiteSettings,
} from '../types';

import { normalizeWhatsappID } from './format';
import {
  computeInvoiceExpiresAt,
  DEFAULT_INACTIVE_PROMO_CONFIG,
  DEFAULT_JAMBI_PROMO_CONFIG,
  evaluateInvoiceValidity,
  getProgramPromoConfig,
  isLegacyV3JambiPromoConfig,
  isLegacyV6PalembangPromoConfig,
  isTransferDateWithinPromo,
  PALEMBANG_LEGACY_JAN_BANNER_URL,
  PALEMBANG_LEGACY_PROGRAM_SLUG,
  PALEMBANG_PROGRAM_ID,
  PALEMBANG_PROGRAM_SLUG,
  resolvePackagePricing,
} from './pricing';
import { getSyncedNowMs, syncServerClock } from './serverClock';

function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function makeClientId(prefix: string): string {
  return `${prefix}_${randomHex(10)}`;
}

export function isJsonResponse(resp: Response): boolean {
  const ct = (resp.headers.get('content-type') || '').toLowerCase();
  return ct.includes('application/json');
}

export function apiUrl(path: string): string {
  const rawBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || '';
  if (!rawBase) return path;
  return `${rawBase.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
}

export function isSafeHttpUrl(raw: string): boolean {
  const trimmed = (raw || '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeImageUrl(raw: string): boolean {
  const trimmed = (raw || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('firestore-asset:')) {
    return /^firestore-asset:[a-zA-Z0-9_-]{12,128}$/.test(trimmed);
  }
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }
  return isSafeHttpUrl(trimmed);
}

const publicAssetObjectUrlCache = new Map<string, string>();

function dataUrlToBlobUrl(dataUrl: string, fallbackMime = 'image/jpeg'): string {
  const [header, base64] = dataUrl.split(',');
  if (!header || !base64) return '';
  const mimeMatch = header.match(/data:([^;]+);base64/i);
  const mimeType = mimeMatch?.[1] || fallbackMime;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return URL.createObjectURL(new Blob([bytes], { type: mimeType }));
}

export async function resolvePublicAssetUrl(rawUrl: string): Promise<string> {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed || !isSafeImageUrl(trimmed)) return '';
  if (!trimmed.startsWith('firestore-asset:')) return trimmed;

  const cached = publicAssetObjectUrlCache.get(trimmed);
  if (cached) return cached;

  const assetId = trimmed.slice('firestore-asset:'.length);
  const snap = await getDoc(doc(db, 'public_assets', assetId));
  if (!snap.exists()) return '';
  const payload = snap.data() as { dataUrl?: string; mimeType?: string };
  if (!payload.dataUrl || !payload.dataUrl.includes(',')) return '';
  if (!/^data:image\/(jpeg|png|webp);base64,/i.test(payload.dataUrl)) return '';

  const blobUrl = dataUrlToBlobUrl(payload.dataUrl, payload.mimeType || 'image/jpeg');
  if (!blobUrl) return '';
  publicAssetObjectUrlCache.set(trimmed, blobUrl);
  return blobUrl;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca file gambar.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

function compressImageDataUrl(
  rawDataUrl: string,
  maxDimension: number,
  quality: number,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        if (width >= height) {
          height = Math.max(1, Math.round((height * maxDimension) / width));
          width = maxDimension;
        } else {
          width = Math.max(1, Math.round((width * maxDimension) / height));
          height = maxDimension;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Browser tidak mendukung pemrosesan gambar.'));
        return;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => reject(new Error('File gambar tidak dapat diproses. Pastikan file tidak rusak.'));
    img.src = rawDataUrl;
  });
}

async function storeProofInFirestore(
  file: File,
  accessToken: string,
  registrationNumber: string,
  onProgress: (percent: number) => void,
): Promise<{
  proofFileId: string;
  proofFilePath: string;
  proofFileName: string;
  proofMimeType: 'image/jpeg' | 'image/png' | 'application/pdf';
}> {
  const lowerType = (file.type || '').toLowerCase();
  const isPdf = lowerType === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const isPng = lowerType === 'image/png' || file.name.toLowerCase().endsWith('.png');
  const isJpg =
    lowerType === 'image/jpeg' ||
    lowerType === 'image/jpg' ||
    file.name.toLowerCase().endsWith('.jpg') ||
    file.name.toLowerCase().endsWith('.jpeg');

  if (!isPdf && !isPng && !isJpg) {
    throw new Error('Format file harus berupa JPG, PNG, atau PDF.');
  }

  onProgress(20);
  let dataUrl = await readFileAsDataUrl(file);
  let finalMime: 'image/jpeg' | 'image/png' | 'application/pdf' = isPdf
    ? 'application/pdf'
    : isPng
      ? 'image/png'
      : 'image/jpeg';

  if (isPdf) {
    if (dataUrl.length > 880_000) {
      throw new Error(
        'Ukuran file PDF terlalu besar (maksimal ~600KB). Silakan unggah screenshot bukti transfer dalam format JPG atau PNG.',
      );
    }
  } else {
    onProgress(45);
    const attempts: Array<{ maxDim: number; quality: number }> = [
      { maxDim: 1280, quality: 0.78 },
      { maxDim: 1024, quality: 0.68 },
      { maxDim: 820, quality: 0.56 },
    ];
    for (const step of attempts) {
      if (dataUrl.length <= 850_000 && finalMime === 'image/jpeg') break;
      dataUrl = await compressImageDataUrl(dataUrl, step.maxDim, step.quality);
      finalMime = 'image/jpeg';
      if (dataUrl.length <= 850_000) break;
    }
    if (dataUrl.length > 880_000) {
      throw new Error(
        'Ukuran gambar bukti transfer masih terlalu besar setelah kompresi. Mohon gunakan foto yang lebih kecil.',
      );
    }
  }

  onProgress(75);
  const proofFileId = makeClientId('prf');
  const cleanName = (file.name || 'bukti-transfer').trim().slice(0, 200) || 'bukti-transfer';
  try {
    await setDoc(doc(db, 'payment_proofs', proofFileId), {
      id: proofFileId,
      accessToken,
      registrationNumber,
      fileName: cleanName,
      mimeType: finalMime,
      dataUrl,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `payment_proofs/${proofFileId}`);
  }

  onProgress(100);
  return {
    proofFileId,
    proofFilePath: `firestore:${proofFileId}`,
    proofFileName: cleanName,
    proofMimeType: finalMime,
  };
}

export async function getAdminAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sesi admin tidak aktif.');
  const token = await user.getIdToken();
  return {
    Authorization: `Bearer ${token}`,
  };
}

export async function fetchAdminProofObjectUrl(proofFilePath: string): Promise<string> {
  if (proofFilePath.startsWith('firestore:')) {
    const proofId = proofFilePath.slice('firestore:'.length);
    const snap = await getDoc(doc(db, 'payment_proofs', proofId));
    if (!snap.exists()) {
      throw new Error('Bukti transfer tidak ditemukan di database.');
    }
    const payload = snap.data() as { dataUrl?: string; mimeType?: string };
    if (!payload.dataUrl || !payload.dataUrl.includes(',')) {
      throw new Error('Data lampiran bukti transfer kosong.');
    }
    const [header, base64] = payload.dataUrl.split(',');
    const mimeMatch = header.match(/data:([^;]+);base64/i);
    const mimeType = mimeMatch?.[1] || payload.mimeType || 'image/jpeg';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mimeType });
    return URL.createObjectURL(blob);
  }

  const headers = await getAdminAuthHeaders();
  const resp = await fetch(proofFilePath, { headers });
  const ct = (resp.headers.get('content-type') || '').toLowerCase();
  if (!resp.ok || ct.includes('text/html')) {
    throw new Error('Bukti transfer tidak tersedia di server.');
  }
  const blob = await resp.blob();
  return URL.createObjectURL(blob);
}

// =========================================================================
// PUBLIC READS (Landing Page, Registration Form, Token-Gated Status Page)
// =========================================================================
const LEGACY_PROGRAM_DATE_LABELS = new Set([
  '21–24 desember 2026',
  '21-24 desember 2026',
  '21 - 24 desember 2026',
  '21 – 24 desember 2026',
  '28–31 desember 2026',
  '28-31 desember 2026',
  '28 - 31 desember 2026',
  '28 – 31 desember 2026',
]);
const LEGACY_PROGRAM_START_ISO = '2026-12-21T08:00:00+07:00';
const LEGACY_PROGRAM_END_ISOS = new Set([
  '2026-12-24T17:00:00+07:00',
  '2026-12-31T17:00:00+07:00',
]);

function isLegacyProgramDateLabel(val?: string): boolean {
  if (!val) return false;
  return LEGACY_PROGRAM_DATE_LABELS.has(val.trim().toLowerCase());
}

function isLegacyPalembangDateLabel(val?: string): boolean {
  const clean = (val || '').trim().toLowerCase();
  return (
    clean === '1–3 januari 2027' ||
    clean === '1-3 januari 2027' ||
    clean === '1 - 3 januari 2027' ||
    clean === '1 – 3 januari 2027'
  );
}

function normalizeLegacyProgramDates(prog: Program): Program {
  if (prog.id === PALEMBANG_PROGRAM_ID) {
    const isLegacySlug = (prog.slug || '').trim() === PALEMBANG_LEGACY_PROGRAM_SLUG;
    const isLegacyDate =
      isLegacyPalembangDateLabel(prog.dateLabel) ||
      prog.startDateIso === '2027-01-01T08:00:00+07:00' ||
      prog.endDateIso === '2027-01-03T17:00:00+07:00';
    const isLegacyPromo = isLegacyV6PalembangPromoConfig(prog.promoConfig);
    const isLegacyDuration = (prog.durationLabel || '').includes('Jumat–Ahad');
    const isLegacyDaySchedule =
      Array.isArray(prog.daySchedules) &&
      prog.daySchedules.some((d) => (d.dateNote || '').includes('Januari 2027'));
    const isLegacyFridayNote = Boolean(
      prog.fridayBreakNote &&
        (prog.fridayBreakNote.includes('Januari 2027') || prog.fridayBreakNote.includes('Shalat Jumat')),
    );
    const isLegacyBanner = (prog.bannerUrl || '').trim() === PALEMBANG_LEGACY_JAN_BANNER_URL;
    const isLegacyWaMsg = Boolean(prog.whatsappMessage && prog.whatsappMessage.includes('1–3 Januari 2027'));
    const isLegacySeo =
      (prog.seoTitle || '').trim() === 'Pelatihan AI Palembang 2027 | SAKITA Intensive AI Bootcamp' ||
      (prog.seoDescription || '').includes('1–3 Januari 2027');
    const hasHotelPhotos = Array.isArray(prog.hotelGallery) && prog.hotelGallery.length > 0;

    return {
      ...prog,
      slug: isLegacySlug ? DEFAULT_PALEMBANG_PROGRAM.slug : prog.slug,
      dateLabel: isLegacyDate ? DEFAULT_PALEMBANG_PROGRAM.dateLabel : prog.dateLabel,
      startDateIso: isLegacyDate ? DEFAULT_PALEMBANG_PROGRAM.startDateIso : prog.startDateIso,
      endDateIso: isLegacyDate ? DEFAULT_PALEMBANG_PROGRAM.endDateIso : prog.endDateIso,
      durationLabel: isLegacyDuration ? DEFAULT_PALEMBANG_PROGRAM.durationLabel : prog.durationLabel,
      daySchedules:
        !Array.isArray(prog.daySchedules) || prog.daySchedules.length === 0 || isLegacyDaySchedule
          ? DEFAULT_PALEMBANG_PROGRAM.daySchedules
          : prog.daySchedules,
      fridayBreakNote: isLegacyFridayNote ? '' : prog.fridayBreakNote || '',
      promoConfig: isLegacyPromo ? DEFAULT_PALEMBANG_PROGRAM.promoConfig : prog.promoConfig,
      // Hide legacy January flyer until admin uploads revised February 2027 flyer
      bannerUrl: isLegacyBanner ? '' : prog.bannerUrl || '',
      hotelGallery: hasHotelPhotos ? prog.hotelGallery : DEFAULT_PALEMBANG_PROGRAM.hotelGallery,
      whatsappMessage: isLegacyWaMsg ? DEFAULT_PALEMBANG_PROGRAM.whatsappMessage : prog.whatsappMessage,
      seoTitle: isLegacySeo ? DEFAULT_PALEMBANG_PROGRAM.seoTitle : prog.seoTitle,
      seoDescription: isLegacySeo ? DEFAULT_PALEMBANG_PROGRAM.seoDescription : prog.seoDescription,
    };
  }
  if (prog.id === MERANGIN_FREE_CLASS_ID) {
    const hasBanner = Boolean(prog.bannerUrl && prog.bannerUrl.trim().length > 0);
    const hasBonusCover = Boolean(prog.freeBonusCoverUrl && prog.freeBonusCoverUrl.trim().length > 0);
    if (hasBanner && hasBonusCover) return prog;
    return {
      ...prog,
      bannerUrl: hasBanner ? prog.bannerUrl : DEFAULT_MERANGIN_FREE_CLASS.bannerUrl,
      freeBonusCoverUrl: hasBonusCover
        ? prog.freeBonusCoverUrl
        : DEFAULT_MERANGIN_FREE_CLASS.freeBonusCoverUrl,
    };
  }
  if (prog.id !== DEFAULT_PROGRAM.id) return prog;
  const nextDateLabel = isLegacyProgramDateLabel(prog.dateLabel)
    ? DEFAULT_PROGRAM.dateLabel
    : prog.dateLabel;
  const nextStartIso =
    prog.startDateIso === LEGACY_PROGRAM_START_ISO
      ? DEFAULT_PROGRAM.startDateIso
      : prog.startDateIso;
  const nextEndIso = LEGACY_PROGRAM_END_ISOS.has(prog.endDateIso)
    ? DEFAULT_PROGRAM.endDateIso
    : prog.endDateIso;
  const nextName =
    prog.name === 'Kelas Intensif AI untuk Pengelolaan Sekolah & Pesantren'
      ? DEFAULT_PROGRAM.name
      : prog.name;
  const nextBatchLabel =
    prog.batchLabel === 'INTENSIVE AI BOOTCAMP 2026'
      ? DEFAULT_PROGRAM.batchLabel
      : prog.batchLabel;
  const nextDurationLabel =
    prog.durationLabel === '4 Hari Pelatihan Intensif'
      ? DEFAULT_PROGRAM.durationLabel
      : prog.durationLabel;
  const nextLocation =
    prog.location === 'Hotel Grand Makmur, Jambi'
      ? DEFAULT_PROGRAM.location
      : prog.location;
  const nextDescription =
    prog.description.includes('4 hari') || prog.description.includes('pengelola sekolah dan pesantren membangun 10 proyek')
      ? DEFAULT_PROGRAM.description
      : prog.description;
  const hasLegacyPackages = !Array.isArray(prog.packages) || prog.packages.length === 0 || isLegacyFlagshipPackages(prog.packages);
  const nextPackages = hasLegacyPackages ? DEFAULT_PROGRAM.packages : prog.packages;
  const nextPrice =
    hasLegacyPackages && (prog.price === 2700000 || prog.price === 3500000)
      ? DEFAULT_PROGRAM.price
      : prog.price;
  const nextPromoConfig =
    !prog.promoConfig || isLegacyV3JambiPromoConfig(prog.promoConfig)
      ? DEFAULT_JAMBI_PROMO_CONFIG
      : prog.promoConfig;
  const nextDaySchedules =
    Array.isArray(prog.daySchedules) && prog.daySchedules.length > 0
      ? prog.daySchedules
      : DEFAULT_PROGRAM.daySchedules;
  const nextFacilities =
    !Array.isArray(prog.facilities) ||
    prog.facilities.length === 0 ||
    prog.facilities.some((f) => f.toLowerCase().includes('menginap di hotel'))
      ? DEFAULT_PROGRAM.facilities
      : prog.facilities;
  const nextCurriculum =
    !Array.isArray(prog.curriculum) ||
    prog.curriculum.length === 0 ||
    prog.curriculum[0]?.title === 'Sistem PPDB Online'
      ? DEFAULT_PROGRAM.curriculum
      : prog.curriculum;
  const nextCategory =
    hasLegacyPackages && prog.category === 'Pendidikan & Pesantren'
      ? DEFAULT_PROGRAM.category
      : prog.category;

  return {
    ...prog,
    name: nextName,
    batchLabel: nextBatchLabel,
    description: nextDescription,
    dateLabel: nextDateLabel,
    startDateIso: nextStartIso,
    endDateIso: nextEndIso,
    durationLabel: nextDurationLabel,
    location: nextLocation,
    price: nextPrice,
    category: nextCategory,
    packages: nextPackages,
    promoConfig: nextPromoConfig,
    daySchedules: nextDaySchedules,
    facilities: nextFacilities,
    curriculum: nextCurriculum,
  };
}

export function isDraftPreviewEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  const previewParam = new URLSearchParams(window.location.search).get('preview');
  if (
    previewParam === 'merangin' ||
    previewParam === 'palembang' ||
    previewParam === 'all' ||
    previewParam === 'draft'
  ) {
    return true;
  }
  const host = (window.location.hostname || '').toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.run.app')
  );
}

export async function fetchPublicPrograms(): Promise<Program[]> {
  const path = 'programs';
  try {
    const q = query(
      collection(db, path),
      where('status', 'in', ['open', 'upcoming', 'closed', 'completed', 'archived']),
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) =>
      normalizeLegacyProgramDates({ ...(d.data() as Program), id: d.id }),
    );
    const hasPalembang = list.some(
      (p) =>
        p.id === PALEMBANG_PROGRAM_ID ||
        p.slug === PALEMBANG_PROGRAM_SLUG ||
        p.slug === PALEMBANG_LEGACY_PROGRAM_SLUG,
    );
    if (!hasPalembang) {
      let existsAsDraftInDb = false;
      try {
        const palSnap = await getDoc(doc(db, path, PALEMBANG_PROGRAM_ID));
        if (palSnap.exists()) {
          existsAsDraftInDb = true;
        }
      } catch {
        // ignore read error; fall back to default Palembang catalog card
      }
      if (!existsAsDraftInDb) {
        list.push(DEFAULT_PALEMBANG_PROGRAM);
      }
    }
    const hasMerangin = list.some(
      (p) => p.id === MERANGIN_FREE_CLASS_ID || p.slug === MERANGIN_FREE_CLASS_SLUG,
    );
    if (!hasMerangin) {
      let existsAsHiddenInDb = false;
      try {
        const merSnap = await getDoc(doc(db, path, MERANGIN_FREE_CLASS_ID));
        if (merSnap.exists()) {
          const merData = merSnap.data() as Partial<Program>;
          if (merData.status === 'archived' || merData.status === 'closed') {
            existsAsHiddenInDb = true;
          }
        }
      } catch {
        // ignore read error; fall back to default Merangin Free Zoom Class card
      }
      if (!existsAsHiddenInDb) {
        list.push(DEFAULT_MERANGIN_FREE_CLASS);
      }
    }
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchProgramBySlugOrId(slugOrId: string): Promise<Program | null> {
  const clean = (slugOrId || '').trim();
  if (!clean) return null;

  const candidateId =
    clean === PALEMBANG_PROGRAM_SLUG || clean === PALEMBANG_LEGACY_PROGRAM_SLUG
      ? PALEMBANG_PROGRAM_ID
      : clean === MERANGIN_FREE_CLASS_SLUG
        ? MERANGIN_FREE_CLASS_ID
        : clean === DEFAULT_PROGRAM.slug
          ? DEFAULT_PROGRAM.id
          : clean;

  if (/^[a-zA-Z0-9_-]{1,128}$/.test(candidateId)) {
    try {
      const snap = await getDoc(doc(db, 'programs', candidateId));
      if (snap.exists()) {
        return normalizeLegacyProgramDates({ ...(snap.data() as Program), id: snap.id });
      }
    } catch {
      // ignore direct get error and fall back gracefully
    }
  }

  // Fallback lookup by slug among public programs for custom admin-created events
  try {
    const publicList = await fetchPublicPrograms();
    const matched = publicList.find((p) => p.slug === clean || p.id === clean);
    if (matched) return matched;
  } catch {
    // ignore
  }

  if (clean === MERANGIN_FREE_CLASS_ID || clean === MERANGIN_FREE_CLASS_SLUG) {
    return DEFAULT_MERANGIN_FREE_CLASS;
  }
  if (
    clean === PALEMBANG_PROGRAM_ID ||
    clean === PALEMBANG_PROGRAM_SLUG ||
    clean === PALEMBANG_LEGACY_PROGRAM_SLUG
  ) {
    return DEFAULT_PALEMBANG_PROGRAM;
  }
  if (clean === DEFAULT_PROGRAM.id || clean === DEFAULT_PROGRAM.slug) {
    return DEFAULT_PROGRAM;
  }
  return null;
}

export function normalizeTrainerProfile(rawInput: unknown, id: string): TrainerProfile {
  const raw = (rawInput && typeof rawInput === 'object' ? rawInput : {}) as Record<string, unknown>;
  const profileMap =
    raw.profile && typeof raw.profile === 'object'
      ? (raw.profile as Record<string, unknown>)
      : {};
  const contentMap =
    raw.content && typeof raw.content === 'object'
      ? (raw.content as Record<string, unknown>)
      : {};
  const layoutMap =
    raw.layout && typeof raw.layout === 'object'
      ? (raw.layout as Record<string, unknown>)
      : {};

  // Merge legacy flat fields with new grouped maps (profile, content, layout)
  const mergedRaw: Partial<TrainerProfile> = {
    ...(raw as Partial<TrainerProfile>),
    ...(profileMap as Partial<TrainerProfile>),
    ...(contentMap as Partial<TrainerProfile>),
    ...(layoutMap as Partial<TrainerProfile>),
  };

  // Pick strict per-ID base so new mentors & Bunda Yasir NEVER inherit Ahmad Mahbubi's biography or credentials
  const base: TrainerProfile =
    id === DEFAULT_PRIMARY_TRAINER.id
      ? DEFAULT_PRIMARY_TRAINER
      : id === DEFAULT_SECOND_TRAINER.id
        ? DEFAULT_SECOND_TRAINER
        : BLANK_TRAINER_BASE;

  const validKeys = new Set<TrainerSectionKey>(DEFAULT_TRAINER_SECTION_ORDER);
  const rawOrder = Array.isArray(mergedRaw.sectionOrder)
    ? mergedRaw.sectionOrder
    : DEFAULT_TRAINER_SECTION_ORDER;
  const dedupedOrder = rawOrder.filter((k): k is TrainerSectionKey => validKeys.has(k));
  const mergedOrder = [
    ...dedupedOrder,
    ...DEFAULT_TRAINER_SECTION_ORDER.filter((k) => !dedupedOrder.includes(k)),
  ];

  const rawPhotoUrl = typeof mergedRaw.photoUrl === 'string' ? mergedRaw.photoUrl.trim() : '';
  const resolvedPhotoUrl =
    rawPhotoUrl || (id === DEFAULT_PRIMARY_TRAINER.id ? OFFICIAL_PRIMARY_TRAINER_PHOTO : '');

  // Gently upgrade untouched V1 primary mentor role/heading strings to V2 defaults without overwriting custom edits
  const upgradedMerged: Partial<TrainerProfile> = { ...mergedRaw };
  if (id === DEFAULT_PRIMARY_TRAINER.id) {
    if ((upgradedMerged.eyebrow || '').trim() === 'MEET YOUR TRAINER') {
      upgradedMerged.eyebrow = DEFAULT_PRIMARY_TRAINER.eyebrow;
    }
    if ((upgradedMerged.sectionSubtitle || '').trim() === 'Kenali Pemateri Utama Anda') {
      upgradedMerged.sectionSubtitle = DEFAULT_PRIMARY_TRAINER.sectionSubtitle;
    }
    if ((upgradedMerged.roleBadge || '').trim() === 'LEAD TRAINER') {
      upgradedMerged.roleBadge = DEFAULT_PRIMARY_TRAINER.roleBadge;
    }
    if ((upgradedMerged.titlePrimary || '').trim() === 'AI Practitioner & Education Innovator') {
      upgradedMerged.titlePrimary = DEFAULT_PRIMARY_TRAINER.titlePrimary;
    }
    if ((upgradedMerged.titleSecondary || '').trim() === 'Founder Sekolah AI Kita (SAKITA)') {
      upgradedMerged.titleSecondary = DEFAULT_PRIMARY_TRAINER.titleSecondary;
    }
  }
  if (id === DEFAULT_SECOND_TRAINER.id) {
    if ((upgradedMerged.titleSecondary || '').trim() === 'Praktisi AI & Lulusan Sistem Informasi') {
      upgradedMerged.titleSecondary = DEFAULT_SECOND_TRAINER.titleSecondary;
    }
    if (
      (upgradedMerged.bio || '').trim() ===
      'Berlatar belakang pendidikan Sistem Informasi dan merupakan praktisi AI yang berfokus pada pemanfaatan teknologi AI dalam pengembangan aplikasi dan solusi digital.'
    ) {
      upgradedMerged.bio = DEFAULT_SECOND_TRAINER.bio;
    }
  }

  return {
    ...base,
    ...upgradedMerged,
    id,
    photoUrl: resolvedPhotoUrl,
    isPrimary:
      typeof mergedRaw.isPrimary === 'boolean'
        ? mergedRaw.isPrimary
        : id === DEFAULT_PRIMARY_TRAINER.id,
    isPublished: typeof mergedRaw.isPublished === 'boolean' ? mergedRaw.isPublished : true,
    displayOrder:
      typeof mergedRaw.displayOrder === 'number'
        ? mergedRaw.displayOrder
        : base.displayOrder || 1,
    expertise: Array.isArray(mergedRaw.expertise) ? mergedRaw.expertise : base.expertise,
    background: Array.isArray(mergedRaw.background) ? mergedRaw.background : base.background,
    tools: Array.isArray(mergedRaw.tools) ? mergedRaw.tools : base.tools,
    portfolio: Array.isArray(mergedRaw.portfolio) ? mergedRaw.portfolio : base.portfolio,
    whyLearnPoints: Array.isArray(mergedRaw.whyLearnPoints)
      ? mergedRaw.whyLearnPoints
      : base.whyLearnPoints,
    sloganLines: Array.isArray(mergedRaw.sloganLines) ? mergedRaw.sloganLines : base.sloganLines,
    sectionVisibility: {
      ...DEFAULT_TRAINER_SECTION_VISIBILITY,
      ...(mergedRaw.sectionVisibility || {}),
    },
    sectionOrder: mergedOrder,
  };
}

export async function fetchPublicTrainers(): Promise<TrainerProfile[]> {
  const path = 'trainers';
  try {
    const q = query(collection(db, path), where('isPublished', '==', true));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) =>
      normalizeTrainerProfile(d.data() as Partial<TrainerProfile>, d.id),
    );

    const seenIds = new Set(items.map((item) => item.id));
    const missingOfficials = DEFAULT_TRAINERS.filter((official) => !seenIds.has(official.id));

    if (missingOfficials.length > 0) {
      const checks = await Promise.all(
        missingOfficials.map(async (official) => {
          try {
            const docSnap = await getDoc(doc(db, path, official.id));
            // Only inject if the document truly does not exist yet in Firestore
            return docSnap.exists() ? null : official;
          } catch {
            // Permission denied means document exists with isPublished == false (intentionally hidden by admin)
            return null;
          }
        }),
      );
      for (const candidate of checks) {
        if (candidate) {
          items.push(candidate);
        }
      }
    }

    return items.sort((a, b) => {
      if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
      return (a.displayOrder || 0) - (b.displayOrder || 0);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

const VALID_DEMO_APP_STATUSES = new Set<DemoAppStatus>([
  'demo_tersedia',
  'dalam_pengembangan',
  'segera_hadir',
]);

function extractDomainFromUrl(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function normalizeDemoApp(raw: Partial<DemoAppItem> | undefined, id: string): DemoAppItem {
  const fallback = DEFAULT_DEMO_APPS.find((item) => item.id === id);
  const rawDemoUrl = typeof raw?.demoUrl === 'string' ? raw.demoUrl.trim() : '';
  const hasExplicitDemoUrl = Boolean(rawDemoUrl && isSafeHttpUrl(rawDemoUrl));

  // If this is one of the 4 official SAKITA apps whose older Firestore doc lacked a live URL or screenshot,
  // hydrate seamlessly with the official live URL & pre-captured screenshot without creating duplicates.
  const safeDemoUrl = hasExplicitDemoUrl
    ? rawDemoUrl
    : fallback?.demoUrl && isSafeHttpUrl(fallback.demoUrl)
      ? fallback.demoUrl
      : '';

  const rawStatus: DemoAppStatus =
    raw?.status && VALID_DEMO_APP_STATUSES.has(raw.status)
      ? raw.status
      : fallback?.status || 'segera_hadir';
  const status: DemoAppStatus =
    !hasExplicitDemoUrl && fallback?.status === 'demo_tersedia' && safeDemoUrl
      ? 'demo_tersedia'
      : rawStatus;

  const rawShot = typeof raw?.screenshotUrl === 'string' ? raw.screenshotUrl.trim() : '';
  const safeShot =
    rawShot && isSafeImageUrl(rawShot)
      ? rawShot
      : fallback?.screenshotUrl && isSafeImageUrl(fallback.screenshotUrl)
        ? fallback.screenshotUrl
        : '';

  const rawOgImg = typeof raw?.ogImageUrl === 'string' ? raw.ogImageUrl.trim() : '';
  const safeOgImg = rawOgImg && /^https:\/\/.+/.test(rawOgImg) ? rawOgImg : '';
  const rawFavicon = typeof raw?.faviconUrl === 'string' ? raw.faviconUrl.trim() : '';
  const safeFavicon = rawFavicon && /^https:\/\/.+/.test(rawFavicon) ? rawFavicon : '';

  return {
    id,
    orderNumber:
      typeof raw?.orderNumber === 'number' && Number.isFinite(raw.orderNumber)
        ? Math.max(1, Math.min(1000, Math.round(raw.orderNumber)))
        : fallback?.orderNumber || 99,
    name: (raw?.name || fallback?.name || 'Aplikasi SAKITA').trim(),
    subtitle: (raw?.subtitle ?? fallback?.subtitle ?? '').trim(),
    category: (raw?.category || fallback?.category || 'Aplikasi Digital').trim(),
    description: (raw?.description ?? fallback?.description ?? '').trim(),
    features: Array.isArray(raw?.features)
      ? raw.features.map((f) => String(f).trim()).filter(Boolean).slice(0, 15)
      : fallback?.features || [],
    icon: (raw?.icon || fallback?.icon || 'LayoutDashboard').trim(),
    status,
    demoUrl: safeDemoUrl,
    screenshotUrl: safeShot,
    isVisible: typeof raw?.isVisible === 'boolean' ? raw.isVisible : true,
    domain: (raw?.domain || fallback?.domain || extractDomainFromUrl(safeDemoUrl)).trim(),
    pageTitle: (raw?.pageTitle ?? fallback?.pageTitle ?? '').trim(),
    metaDescription: (raw?.metaDescription ?? fallback?.metaDescription ?? '').trim(),
    ogTitle: (raw?.ogTitle ?? '').trim(),
    ogDescription: (raw?.ogDescription ?? '').trim(),
    ogImageUrl: safeOgImg,
    faviconUrl: safeFavicon,
    screenshotSource: (raw?.screenshotSource || fallback?.screenshotSource) as
      | DemoScreenshotSource
      | undefined,
    previewUpdatedAt: (raw?.previewUpdatedAt || '').trim(),
    createdAt: raw?.createdAt,
    updatedAt: raw?.updatedAt,
  };
}

function normalizeDemoUrlKey(rawUrl: string): string {
  return (rawUrl || '').trim().toLowerCase().replace(/\/+$/, '');
}

export async function fetchPublicDemoApps(): Promise<DemoAppItem[]> {
  const path = 'demo_apps';
  try {
    const q = query(collection(db, path), where('isVisible', '==', true));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => normalizeDemoApp(d.data() as Partial<DemoAppItem>, d.id));

    const seenIds = new Set(items.map((item) => item.id));
    const seenUrls = new Set(items.map((item) => normalizeDemoUrlKey(item.demoUrl)).filter(Boolean));

    // If a newly added official default app has not yet been seeded into Firestore by an admin login,
    // verify it truly does not exist in Firestore (not hidden by admin) before displaying it immediately.
    const missingOfficials = DEFAULT_DEMO_APPS.filter(
      (official) =>
        !seenIds.has(official.id) &&
        !seenUrls.has(normalizeDemoUrlKey(official.demoUrl)),
    );

    if (missingOfficials.length > 0) {
      const checks = await Promise.all(
        missingOfficials.map(async (official) => {
          try {
            const docSnap = await getDoc(doc(db, path, official.id));
            // Only inject if the document truly does not exist yet in Firestore
            return docSnap.exists() ? null : official;
          } catch {
            // Permission denied means document exists with isVisible == false (intentionally hidden by admin)
            return null;
          }
        }),
      );
      for (const candidate of checks) {
        if (candidate) {
          items.push(candidate);
        }
      }
    }

    return items.sort((a, b) => a.orderNumber - b.orderNumber || a.name.localeCompare(b.name));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

const LEGACY_WHATSAPP_DIGITS = new Set(['085769427335', '6285769427335']);
const LEGACY_HERO_HEADLINES = new Set([
  'Saatnya Sekolah dan Pesantren Anda Naik Kelas.',
  'Bangun Aplikasi Sendiri dengan AI.\nTanpa Harus Bisa Coding.',
]);
const LEGACY_HERO_SUBHEADLINES = new Set([
  'Bangun Sistem Digital Sendiri dengan AI. Tanpa Harus Bisa Coding.',
  'Belajar AI, Bangun Aplikasi Sendiri, dan Buka Peluang Penghasilan Baru.',
  'Digitalisasikan sekolah dan pesantren Anda, kuasai keterampilan masa depan, dan buka peluang penghasilan baru.',
]);

function isLegacyWhatsappNumber(val?: string): boolean {
  if (!val) return false;
  const digits = val.replace(/\D/g, '');
  return LEGACY_WHATSAPP_DIGITS.has(digits);
}

function isLegacySchoolOnlyFaqList(faqs?: FaqItem[]): boolean {
  if (!Array.isArray(faqs) || faqs.length === 0) return true;
  return faqs.some(
    (item) =>
      (item.answer || '').includes('Paket Premium Rp2.700.000') ||
      (item.answer || '').includes('khusus bagi pengelola sekolah dan pesantren'),
  );
}

function mergeAdminFaqSlots(existingFaqs: FaqItem[] | undefined): { faqs: FaqItem[]; changed: boolean } {
  if (isLegacySchoolOnlyFaqList(existingFaqs)) {
    return {
      faqs: DEFAULT_WEBSITE_SETTINGS.faqs.map((item) => ({ ...item })),
      changed: true,
    };
  }

  const baseList = existingFaqs!.map((item) => ({ ...item }));
  let changed = false;

  const normalizedExisting = new Set(
    baseList.map((f) => f.question.trim().toLowerCase().replace(/\s+/g, ' ')),
  );
  for (const question of ADDITIONAL_ADMIN_FAQ_QUESTIONS) {
    const key = question.trim().toLowerCase().replace(/\s+/g, ' ');
    if (!normalizedExisting.has(key)) {
      baseList.push({ question, answer: '' });
      normalizedExisting.add(key);
      changed = true;
    }
  }

  return { faqs: baseList, changed };
}

export async function fetchWebsiteSettings(): Promise<WebsiteSettings> {
  const path = 'website_settings/default';
  try {
    const snap = await getDoc(doc(db, 'website_settings', 'default'));
    if (!snap.exists()) return DEFAULT_WEBSITE_SETTINGS;
    const merged = { ...DEFAULT_WEBSITE_SETTINGS, ...(snap.data() as WebsiteSettings) };
    if (isLegacyWhatsappNumber(merged.whatsappNumber)) {
      merged.whatsappNumber = DEFAULT_WEBSITE_SETTINGS.whatsappNumber;
    }
    if (LEGACY_HERO_HEADLINES.has((merged.heroHeadline || '').trim())) {
      merged.heroHeadline = DEFAULT_WEBSITE_SETTINGS.heroHeadline;
      merged.heroEyebrow = DEFAULT_WEBSITE_SETTINGS.heroEyebrow;
    }
    if (LEGACY_HERO_SUBHEADLINES.has((merged.heroSubheadline || '').trim())) {
      merged.heroSubheadline = DEFAULT_WEBSITE_SETTINGS.heroSubheadline;
      merged.heroDescription = DEFAULT_WEBSITE_SETTINGS.heroDescription;
      merged.tagline = DEFAULT_WEBSITE_SETTINGS.tagline;
    }
    if (
      !Array.isArray(merged.hotelGallery) ||
      merged.hotelGallery.length === 0 ||
      merged.hotelGallery.some((h) => (h.caption || '').includes('Kamar Akomodasi'))
    ) {
      merged.hotelGallery = OFFICIAL_HOTEL_GALLERY;
    }
    if (
      !Array.isArray(merged.projects) ||
      merged.projects.length === 0 ||
      merged.projects[0]?.title === 'Sistem PPDB Online'
    ) {
      merged.projects = DEFAULT_WEBSITE_SETTINGS.projects;
    }
    if (
      !Array.isArray(merged.facilities) ||
      merged.facilities.length === 0 ||
      merged.facilities.some((f) => f.toLowerCase().includes('menginap di hotel'))
    ) {
      merged.facilities = DEFAULT_WEBSITE_SETTINGS.facilities;
    }
    if ((merged.termsConditions || '').includes('4 hari pelatihan')) {
      merged.termsConditions = DEFAULT_WEBSITE_SETTINGS.termsConditions;
      merged.privacyPolicy = DEFAULT_WEBSITE_SETTINGS.privacyPolicy;
    }
    const faqMerged = mergeAdminFaqSlots(merged.faqs);
    merged.faqs = faqMerged.faqs;
    return merged;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchBankSettings(): Promise<BankSettings> {
  const path = 'bank_settings/default';
  try {
    const snap = await getDoc(doc(db, 'bank_settings', 'default'));
    if (!snap.exists()) return DEFAULT_BANK_SETTINGS;
    return { ...DEFAULT_BANK_SETTINGS, ...(snap.data() as BankSettings) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchRegistrationTicket(accessToken: string): Promise<RegistrationTicket | null> {
  const path = `registration_tickets/${accessToken}`;
  try {
    const snap = await getDoc(doc(db, 'registration_tickets', accessToken));
    if (!snap.exists()) return null;
    const ticket = snap.data() as RegistrationTicket;
    if (ticket.programId === DEFAULT_PROGRAM.id && isLegacyProgramDateLabel(ticket.programDates)) {
      return { ...ticket, programDates: DEFAULT_PROGRAM.dateLabel };
    }
    return ticket;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

// =========================================================================
// PARTICIPANT REGISTRATION & PAYMENT PROOF FLOW
// =========================================================================
export interface CreateRegistrationInput {
  programId: string;
  packageCode: TrainingPackageCode;
  fullName: string;
  gender: 'Laki-laki' | 'Perempuan';
  whatsapp: string;
  email: string;
  institution?: string;
  position: string;
  profession?: string;
  trainingGoal?: string;
  infoSource?: string;
  city: string;
  province?: string;
  aiExperience?: string;
  expectations?: string;
  joinWaitlistIfFull?: boolean;
}

export async function createRegistrationTransaction(
  input: CreateRegistrationInput,
): Promise<{ registration: Registration; ticket: RegistrationTicket; isWaitlist: boolean }> {
  // 1. Validate locally first so static hosting & Express server enforce identical rules
  const trimmedName = input.fullName.trim();
  const trimmedEmail = input.email.trim().toLowerCase();
  const localNormalizedWa = normalizeWhatsappID(input.whatsapp.trim());
  const requestedPackageCode = (input.packageCode || '').trim();
  if (!isValidTrainingPackageCode(requestedPackageCode)) {
    throw new Error('Silakan pilih paket pelatihan yang valid.');
  }
  if (trimmedName.length < 2) {
    throw new Error('Nama lengkap wajib diisi minimal 2 karakter.');
  }
  if (!/^62[0-9]{8,15}$/.test(localNormalizedWa)) {
    throw new Error('Format nomor WhatsApp tidak valid. Contoh: 081234567890.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    throw new Error('Format alamat email tidak valid.');
  }

  // Try Express backend initializer first (authoritative server pricing & clock); seamlessly fall back on static hosts
  let registrationId = `reg_${randomHex(12)}`;
  let accessToken = randomHex(24);
  let normalizedWhatsapp = localNormalizedWa;
  let validatedPackageCode = requestedPackageCode;
  let serverPricingQuote: {
    packagePrice: number;
    normalPrice: number;
    promoDiscount: number;
    pricingTier: 'early_bird' | 'normal';
    invoiceExpiresAt: string;
    serverNowMs: number;
  } | null = null;

  try {
    const initResp = await fetch('/api/registration/init', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: trimmedName,
        whatsapp: input.whatsapp.trim(),
        email: trimmedEmail,
        packageCode: requestedPackageCode,
        programId: input.programId,
      }),
    });
    if (isJsonResponse(initResp)) {
      const initData = (await initResp.json()) as {
        registrationId?: string;
        accessToken?: string;
        normalizedWhatsapp?: string;
        packageCode?: string;
        packagePrice?: number;
        normalPrice?: number;
        promoDiscount?: number;
        pricingTier?: 'early_bird' | 'normal';
        invoiceExpiresAt?: string;
        serverNowMs?: number;
        error?: string;
      };
      if (!initResp.ok) {
        throw new Error(initData.error || 'Gagal menginisialisasi pendaftaran di server.');
      }
      if (initData.registrationId && initData.accessToken && initData.normalizedWhatsapp) {
        registrationId = initData.registrationId;
        accessToken = initData.accessToken;
        normalizedWhatsapp = initData.normalizedWhatsapp;
      }
      if (initData.packageCode && isValidTrainingPackageCode(initData.packageCode)) {
        validatedPackageCode = initData.packageCode;
      }
      if (
        typeof initData.packagePrice === 'number' &&
        typeof initData.normalPrice === 'number' &&
        (initData.pricingTier === 'early_bird' || initData.pricingTier === 'normal')
      ) {
        serverPricingQuote = {
          packagePrice: initData.packagePrice,
          normalPrice: initData.normalPrice,
          promoDiscount: Number(initData.promoDiscount || 0),
          pricingTier: initData.pricingTier,
          invoiceExpiresAt: initData.invoiceExpiresAt || '',
          serverNowMs: Number(initData.serverNowMs || getSyncedNowMs()),
        };
      }
    }
  } catch (err) {
    // Re-throw genuine backend validation/rate-limit errors; ignore missing /api route on static hosts
    if (
      err instanceof Error &&
      !(err instanceof TypeError) &&
      !(err instanceof SyntaxError) &&
      !err.message.toLowerCase().includes('fetch')
    ) {
      throw err;
    }
  }

  // 2. Atomic Firestore transaction for unique sequential registrationNumber & waitlist counter
  const resolvedProgramId =
    input.programId === PALEMBANG_PROGRAM_SLUG || input.programId === PALEMBANG_LEGACY_PROGRAM_SLUG
      ? PALEMBANG_PROGRAM_ID
      : input.programId === DEFAULT_PROGRAM.slug
        ? DEFAULT_PROGRAM.id
        : input.programId;
  const programRef = doc(db, 'programs', resolvedProgramId);
  const regRef = doc(db, 'registrations', registrationId);
  const ticketRef = doc(db, 'registration_tickets', accessToken);

  try {
    const result = await runTransaction(db, async (tx) => {
      const progSnap = await tx.get(programRef);
      if (!progSnap.exists()) {
        throw new Error('Program pelatihan tidak ditemukan di database.');
      }
      const prog = normalizeLegacyProgramDates({ ...(progSnap.data() as Program), id: progSnap.id });
      if (prog.status !== 'open') {
        throw new Error('Pendaftaran untuk program ini saat ini belum dibuka atau sudah ditutup.');
      }

      const programPackages = getProgramPackages(prog);
      const canonicalPackage =
        programPackages.find((pkg) => pkg.code === validatedPackageCode) ||
        getTrainingPackageByCode(validatedPackageCode, prog);
      if (!canonicalPackage) {
        throw new Error('Pilihan paket pelatihan tidak ditemukan pada program ini.');
      }

      // Authoritative pricing calculation (server quote takes priority; synced clock fallback for static hosting)
      const effectiveNowMs = serverPricingQuote?.serverNowMs ?? getSyncedNowMs();
      const localResolved = resolvePackagePricing(canonicalPackage, prog, effectiveNowMs);
      const finalAmount = serverPricingQuote
        ? serverPricingQuote.packagePrice
        : localResolved.effectivePrice;
      const finalNormalPrice = serverPricingQuote
        ? serverPricingQuote.normalPrice
        : localResolved.normalPrice;
      const finalPromoDiscount = serverPricingQuote
        ? serverPricingQuote.promoDiscount
        : localResolved.savings;
      const finalPricingTier: 'early_bird' | 'normal' = serverPricingQuote
        ? serverPricingQuote.pricingTier
        : localResolved.pricingTier;
      const finalInvoiceExpiresAt =
        serverPricingQuote?.invoiceExpiresAt ||
        computeInvoiceExpiresAt(
          effectiveNowMs,
          prog.reservationHours || 48,
          localResolved.promo,
          localResolved.isPromoApplied,
        );

      const remaining = Math.max(0, prog.quota - prog.confirmedCount - prog.reservedCount);
      const isWaitlist = remaining <= 0 || Boolean(input.joinWaitlistIfFull);
      const nextSeq = (prog.registrationSeq || 0) + 1;
      const year = (prog.startDateIso || '2026').slice(0, 4);
      const registrationNumber = `SAKITA-${year}-${String(nextSeq).padStart(4, '0')}`;

      const nowIso = new Date(effectiveNowMs).toISOString();
      const cleanProfession = (input.profession || input.position || '').trim().slice(0, 120);
      const cleanInstitution = (input.institution || '').trim().slice(0, 180);
      const cleanProvince = (input.province || '').trim().slice(0, 100);
      const cleanGoal = (input.trainingGoal || input.expectations || '').trim().slice(0, 1000);
      const cleanInfoSource = (input.infoSource || '').trim().slice(0, 120);

      const registration: Registration = {
        id: registrationId,
        registrationNumber,
        accessToken,
        programId: prog.id,
        programName: prog.name,
        fullName: input.fullName.trim().slice(0, 140),
        gender: input.gender,
        whatsapp: normalizedWhatsapp,
        email: input.email.trim().toLowerCase().slice(0, 160),
        institution: cleanInstitution,
        position: cleanProfession || 'Peserta Umum',
        profession: cleanProfession,
        trainingGoal: cleanGoal,
        infoSource: cleanInfoSource,
        city: input.city.trim().slice(0, 100),
        province: cleanProvince,
        aiExperience: (input.aiExperience || '').trim().slice(0, 1000),
        expectations: cleanGoal,
        registrationStatus: isWaitlist ? 'waitlist' : 'pending_payment',
        paymentStatus: isWaitlist ? 'daftar_tunggu' : 'belum_unggah',
        amount: finalAmount,
        packageCode: canonicalPackage.code,
        packageName: canonicalPackage.name,
        packagePrice: finalAmount,
        includesLodging: canonicalPackage.includesLodging,
        pricingTier: finalPricingTier,
        normalPrice: finalNormalPrice,
        promoDiscount: finalPromoDiscount,
        invoiceExpiresAt: isWaitlist ? '' : finalInvoiceExpiresAt,
        rejectionReason: '',
        reservationExpiresAt: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const ticket: RegistrationTicket = {
        accessToken,
        registrationId,
        registrationNumber,
        programId: prog.id,
        programName: prog.name,
        programDates: prog.dateLabel,
        programLocation: prog.location,
        fullName: registration.fullName,
        institution: registration.institution || cleanProfession,
        amount: finalAmount,
        packageCode: canonicalPackage.code,
        packageName: canonicalPackage.name,
        packagePrice: finalAmount,
        includesLodging: canonicalPackage.includesLodging,
        pricingTier: finalPricingTier,
        normalPrice: finalNormalPrice,
        promoDiscount: finalPromoDiscount,
        invoiceExpiresAt: isWaitlist ? '' : finalInvoiceExpiresAt,
        registrationStatus: registration.registrationStatus,
        paymentStatus: registration.paymentStatus,
        rejectionReason: '',
        reservationExpiresAt: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      tx.update(programRef, {
        registrationSeq: nextSeq,
        waitlistCount: isWaitlist ? (prog.waitlistCount || 0) + 1 : prog.waitlistCount || 0,
        updatedAt: serverTimestamp(),
      });
      tx.set(regRef, registration);
      tx.set(ticketRef, ticket);

      return {
        registration: { ...registration, createdAt: nowIso, updatedAt: nowIso },
        ticket: { ...ticket, createdAt: nowIso, updatedAt: nowIso },
        isWaitlist,
      };
    });

    return result;
  } catch (error) {
    if (error instanceof Error && !error.message.toLowerCase().includes('permission')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `registrations/${registrationId}`);
  }
}

/**
 * Scenario C enforcement: When an unpaid Early Bird invoice expires after the promo deadline,
 * atomically re-prices the registration & ticket upward to the authoritative Normal price.
 * Never mutates already-verified (LUNAS) or under-verification records.
 */
export async function refreshExpiredInvoiceToNormalPrice(accessToken: string): Promise<{
  updated: boolean;
  ticket: RegistrationTicket | null;
  previousAmount?: number;
  newAmount?: number;
}> {
  const syncedNowMs = await syncServerClock(true);
  const ticketRef = doc(db, 'registration_tickets', accessToken);
  const initialSnap = await getDoc(ticketRef);
  if (!initialSnap.exists()) {
    return { updated: false, ticket: null };
  }
  const initialTicket = initialSnap.data() as RegistrationTicket;
  if (
    initialTicket.paymentStatus === 'lunas' ||
    initialTicket.paymentStatus === 'menunggu_verifikasi' ||
    initialTicket.paymentStatus === 'daftar_tunggu' ||
    initialTicket.registrationStatus === 'cancelled'
  ) {
    return { updated: false, ticket: initialTicket };
  }

  // Consult server authoritative quote if backend is reachable
  let serverQuote: { normalPrice: number; serverNowMs: number } | null = null;
  try {
    const resp = await fetch('/api/pricing/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        programId: initialTicket.programId,
        packageCode: initialTicket.packageCode || 'sakita_intensive',
      }),
    });
    if (resp.ok && isJsonResponse(resp)) {
      const data = (await resp.json()) as { normalPrice?: number; serverNowMs?: number };
      if (typeof data.normalPrice === 'number') {
        serverQuote = {
          normalPrice: data.normalPrice,
          serverNowMs: Number(data.serverNowMs || syncedNowMs),
        };
      }
    }
  } catch {
    // Fallback to synced clock + live Firestore program doc
  }

  const effectiveNowMs = serverQuote?.serverNowMs ?? syncedNowMs;
  const programRef = doc(db, 'programs', initialTicket.programId);
  const regRef = doc(db, 'registrations', initialTicket.registrationId);

  try {
    return await runTransaction(db, async (tx) => {
      const [progSnap, tSnap] = await Promise.all([tx.get(programRef), tx.get(ticketRef)]);
      if (!progSnap.exists() || !tSnap.exists()) {
        return { updated: false, ticket: null };
      }
      const prog = normalizeLegacyProgramDates({ ...(progSnap.data() as Program), id: progSnap.id });
      const ticket = tSnap.data() as RegistrationTicket;

      if (
        ticket.paymentStatus === 'lunas' ||
        ticket.paymentStatus === 'menunggu_verifikasi' ||
        ticket.paymentStatus === 'daftar_tunggu' ||
        ticket.registrationStatus === 'cancelled'
      ) {
        return { updated: false, ticket };
      }

      const pkg = getTrainingPackageByCode(ticket.packageCode, prog);
      const validity = evaluateInvoiceValidity(ticket, pkg, prog, effectiveNowMs);
      if (!validity.isExpiredEarlyBird) {
        return { updated: false, ticket };
      }

      const normalPrice = Math.max(
        ticket.amount,
        serverQuote?.normalPrice ?? validity.requiredNormalPrice,
      );
      const ttlHours = prog.reservationHours || 48;
      const nextInvoiceExpiresAt = new Date(effectiveNowMs + ttlHours * 3600 * 1000).toISOString();

      const pricePatch = {
        amount: normalPrice,
        packagePrice: normalPrice,
        pricingTier: 'normal' as const,
        normalPrice,
        promoDiscount: 0,
        invoiceExpiresAt: nextInvoiceExpiresAt,
        updatedAt: serverTimestamp(),
      };

      tx.update(regRef, pricePatch);
      tx.update(ticketRef, pricePatch);

      return {
        updated: true,
        previousAmount: ticket.amount,
        newAmount: normalPrice,
        ticket: {
          ...ticket,
          amount: normalPrice,
          packagePrice: normalPrice,
          pricingTier: 'normal',
          normalPrice,
          promoDiscount: 0,
          invoiceExpiresAt: nextInvoiceExpiresAt,
        },
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `registration_tickets/${accessToken}`);
  }
}

export function uploadProofFileWithProgress(
  file: File,
  accessToken: string,
  registrationNumber: string,
  onProgress: (percent: number) => void,
): Promise<{
  proofFileId: string;
  proofFilePath: string;
  proofFileName: string;
  proofMimeType: 'image/jpeg' | 'image/png' | 'application/pdf';
}> {
  return new Promise((resolve, reject) => {
    const fallbackToFirestore = () => {
      storeProofInFirestore(file, accessToken, registrationNumber, onProgress)
        .then(resolve)
        .catch(reject);
    };

    const formData = new FormData();
    formData.append('file', file);
    formData.append('accessToken', accessToken);
    formData.append('registrationNumber', registrationNumber);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/uploads/proof', true);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.min(90, Math.round((event.loaded / event.total) * 90)));
      }
    };

    xhr.onload = () => {
      const contentType = (xhr.getResponseHeader('content-type') || '').toLowerCase();
      if (!contentType.includes('application/json')) {
        // Static hosting (e.g., custom domain without Express) returned HTML/404 -> store securely in Firestore
        fallbackToFirestore();
        return;
      }
      try {
        const parsed = JSON.parse(xhr.responseText) as {
          proofFileId?: string;
          proofFilePath?: string;
          proofFileName?: string;
          proofMimeType?: 'image/jpeg' | 'image/png' | 'application/pdf';
          error?: string;
        };
        if (
          xhr.status >= 200 &&
          xhr.status < 300 &&
          parsed.proofFilePath &&
          parsed.proofMimeType &&
          parsed.proofFileId &&
          parsed.proofFileName
        ) {
          onProgress(100);
          resolve({
            proofFileId: parsed.proofFileId,
            proofFilePath: parsed.proofFilePath,
            proofFileName: parsed.proofFileName,
            proofMimeType: parsed.proofMimeType,
          });
        } else if (xhr.status === 404 || xhr.status === 405) {
          fallbackToFirestore();
        } else {
          reject(new Error(parsed.error || 'Gagal mengunggah file bukti transfer.'));
        }
      } catch {
        fallbackToFirestore();
      }
    };

    xhr.onerror = () => fallbackToFirestore();
    xhr.send(formData);
  });
}

export interface SubmitPaymentProofInput {
  registrationId: string;
  registrationNumber: string;
  accessToken: string;
  programId: string;
  programName: string;
  packageCode?: TrainingPackageCode;
  packageName?: string;
  includesLodging?: boolean;
  fullName: string;
  email: string;
  institution: string;
  position: string;
  amount: number;
  senderName: string;
  senderBank: string;
  transferDate: string;
  transferAmount: number;
  proofFilePath: string;
  proofFileName: string;
  proofMimeType: 'image/jpeg' | 'image/png' | 'application/pdf';
}

export async function submitPaymentProofTransaction(input: SubmitPaymentProofInput): Promise<{
  paymentId: string;
  reservationExpiresAt: string;
  effectiveExpectedAmount: number;
  repricedToNormal: boolean;
}> {
  const paymentId = makeClientId('pay');
  const programRef = doc(db, 'programs', input.programId);
  const regRef = doc(db, 'registrations', input.registrationId);
  const ticketRef = doc(db, 'registration_tickets', input.accessToken);
  const payRef = doc(db, 'payments', paymentId);

  let reservationExpiresAt = '';
  let resolvedPackageName = input.packageName;
  let resolvedIncludesLodging = input.includesLodging;
  let effectiveExpectedAmount = input.amount;
  let repricedToNormal = false;

  // Consult server pricing oracle first so backend clock & transfer-date check are authoritative
  let serverCheck: {
    serverNowMs: number;
    normalPrice: number;
    promoPrice: number;
    transferDateEligible: boolean;
  } | null = null;
  try {
    const resp = await fetch('/api/pricing/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        programId: input.programId,
        packageCode: input.packageCode || 'sakita_intensive',
        transferDate: input.transferDate,
      }),
    });
    if (resp.ok && isJsonResponse(resp)) {
      const data = (await resp.json()) as {
        serverNowMs?: number;
        normalPrice?: number;
        promoPrice?: number;
        transferDateEligible?: boolean;
      };
      if (typeof data.normalPrice === 'number') {
        serverCheck = {
          serverNowMs: Number(data.serverNowMs || getSyncedNowMs()),
          normalPrice: data.normalPrice,
          promoPrice: Number(data.promoPrice ?? data.normalPrice),
          transferDateEligible: Boolean(data.transferDateEligible),
        };
      }
    }
  } catch {
    // Fallback to synced clock + live Firestore program doc
  }

  const effectiveNowMs = serverCheck?.serverNowMs ?? getSyncedNowMs();

  try {
    await runTransaction(db, async (tx) => {
      const progSnap = await tx.get(programRef);
      const ticketSnap = await tx.get(ticketRef);

      if (!progSnap.exists() || !ticketSnap.exists()) {
        throw new Error('Data program atau pendaftaran tidak ditemukan.');
      }

      const prog = normalizeLegacyProgramDates({ ...(progSnap.data() as Program), id: progSnap.id });
      const ticket = ticketSnap.data() as RegistrationTicket;

      if (ticket.paymentStatus === 'lunas') {
        throw new Error('Pembayaran pendaftaran ini sudah berstatus LUNAS.');
      }
      if (ticket.paymentStatus === 'menunggu_verifikasi') {
        throw new Error('Bukti pembayaran Anda sudah dikirim dan sedang menunggu verifikasi admin.');
      }

      const needsSeatHold = ticket.paymentStatus === 'belum_unggah' || ticket.paymentStatus === 'ditolak';
      if (needsSeatHold) {
        if (prog.confirmedCount + prog.reservedCount >= prog.quota) {
          throw new Error(
            'Mohon maaf, kuota kursi untuk angkatan ini baru saja terpenuhi. Silakan hubungi admin SAKITA melalui WhatsApp untuk konfirmasi.',
          );
        }
        tx.update(programRef, {
          reservedCount: prog.reservedCount + 1,
          updatedAt: serverTimestamp(),
        });
      }

      const ttlHours = prog.reservationHours || 48;
      reservationExpiresAt = new Date(effectiveNowMs + ttlHours * 3600 * 1000).toISOString();

      const pkgFromTicket = getTrainingPackageByCode(ticket.packageCode ?? input.packageCode, prog);
      const resolvedCode = pkgFromTicket?.code || ticket.packageCode || input.packageCode;
      if (pkgFromTicket) {
        resolvedPackageName = ticket.packageName || pkgFromTicket.name;
        resolvedIncludesLodging =
          typeof ticket.includesLodging === 'boolean'
            ? ticket.includesLodging
            : pkgFromTicket.includesLodging;
      } else if (ticket.packageName) {
        resolvedPackageName = ticket.packageName;
      }

      // Evaluate Early Bird vs Normal eligibility based on verifiable transferDate (Scenarios C & D)
      const promoConfig = getProgramPromoConfig(prog);
      const validity = evaluateInvoiceValidity(ticket, pkgFromTicket, prog, effectiveNowMs);
      const transferWithinPromo = serverCheck
        ? serverCheck.transferDateEligible
        : isTransferDateWithinPromo(input.transferDate, promoConfig);

      const pkgNormalPrice = Math.max(
        ticket.amount,
        serverCheck?.normalPrice ?? validity.requiredNormalPrice,
      );
      const pkgPromoPrice = serverCheck?.promoPrice ?? ticket.amount;

      let pricingTierAtPayment: 'early_bird' | 'normal' =
        ticket.pricingTier === 'early_bird' ? 'early_bird' : 'normal';
      let expectedAmountAtPayment = ticket.amount;
      let invoicePriceUpgrade: Record<string, unknown> = {};

      // Scenario C: Early Bird expired AND transfer was made AFTER promo deadline -> upgrade bill to Normal price
      // (Never delete or reject the transfer proof; record actual transferAmount so admin sees exact remaining balance!)
      if (validity.isExpiredEarlyBird && !transferWithinPromo) {
        pricingTierAtPayment = 'normal';
        expectedAmountAtPayment = pkgNormalPrice;
        repricedToNormal = pkgNormalPrice > ticket.amount;
        invoicePriceUpgrade = {
          amount: pkgNormalPrice,
          packagePrice: pkgNormalPrice,
          pricingTier: 'normal',
          normalPrice: pkgNormalPrice,
          promoDiscount: 0,
          invoiceExpiresAt: reservationExpiresAt,
        };
      } else if (promoConfig.enabled && transferWithinPromo && pkgPromoPrice < pkgNormalPrice) {
        // Scenario D: Paid within Early Bird window (even if uploaded/verified after cutoff) -> Early Bird remains valid
        pricingTierAtPayment = 'early_bird';
        expectedAmountAtPayment = ticket.amount;
      }

      effectiveExpectedAmount = expectedAmountAtPayment;

      const paymentDoc: Payment = {
        id: paymentId,
        registrationId: input.registrationId,
        registrationNumber: input.registrationNumber,
        accessToken: input.accessToken,
        programId: input.programId,
        ...(resolvedCode && resolvedPackageName
          ? {
              packageCode: resolvedCode,
              packageName: resolvedPackageName,
            }
          : {}),
        pricingTierAtPayment,
        expectedAmountAtPayment,
        paidWithinPromoWindow: transferWithinPromo,
        senderName: input.senderName.trim().slice(0, 140),
        senderBank: input.senderBank.trim().slice(0, 100),
        transferDate: input.transferDate,
        transferAmount: Number(input.transferAmount),
        proofFilePath: input.proofFilePath,
        proofFileName: input.proofFileName.slice(0, 200),
        proofMimeType: input.proofMimeType,
        verificationStatus: 'menunggu_verifikasi',
        verifiedBy: '',
        verifiedAt: '',
        rejectionReason: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const statusUpdatePayload = {
        paymentStatus: 'menunggu_verifikasi',
        registrationStatus: 'active',
        reservationExpiresAt,
        rejectionReason: '',
        ...invoicePriceUpgrade,
        updatedAt: serverTimestamp(),
      };

      tx.set(payRef, paymentDoc);
      tx.update(regRef, statusUpdatePayload);
      tx.update(ticketRef, statusUpdatePayload);
    });
  } catch (error) {
    if (error instanceof Error && !error.message.toLowerCase().includes('permission')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `payments/${paymentId}`);
  }

  // Best-effort notification dispatch — failure MUST NOT affect saved registration
  try {
    const resp = await fetch(apiUrl('/api/notifications/dispatch-submission'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        accessToken: input.accessToken,
        registrationNumber: input.registrationNumber,
        fullName: input.fullName,
        email: input.email,
        institution: input.institution,
        position: input.position,
        programName: input.programName,
        packageName: resolvedPackageName,
        includesLodging: resolvedIncludesLodging,
        amount: input.transferAmount,
        senderName: input.senderName.trim(),
        senderBank: input.senderBank.trim(),
        transferDate: input.transferDate,
      }),
    });
    if (resp.ok && isJsonResponse(resp)) {
      const data = (await resp.json()) as {
        results?: Array<{
          channel: NotificationLog['channel'];
          recipient: string;
          subject: string;
          status: NotificationLog['status'];
          attempts: number;
          errorMessage: string;
          payloadSummary: string;
        }>;
      };
      if (Array.isArray(data.results)) {
        for (const item of data.results) {
          const logId = makeClientId('nlog');
          await setDoc(doc(db, 'notification_logs', logId), {
            id: logId,
            eventKey: `submission:${input.registrationNumber}:${item.channel}`,
            channel: item.channel,
            recipient: item.recipient.slice(0, 180),
            subject: (item.subject || '').slice(0, 200),
            registrationNumber: input.registrationNumber,
            status: item.status,
            attempts: item.attempts,
            errorMessage: (item.errorMessage || '').slice(0, 500),
            payloadSummary: (item.payloadSummary || '').slice(0, 1000),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
    }
  } catch (err) {
    console.warn('Notification dispatch failed non-fatally:', err);
  }

  return { paymentId, reservationExpiresAt, effectiveExpectedAmount, repricedToNormal };
}

export async function fetchUnlockedCommunityLink(accessToken: string): Promise<{
  unlocked: boolean;
  configured: boolean;
  communityName?: string;
  description?: string;
  whatsappInviteUrl?: string;
}> {
  try {
    const resp = await fetch('/api/community/access', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessToken }),
    });
    if (isJsonResponse(resp)) {
      if (resp.ok) {
        return (await resp.json()) as {
          unlocked: boolean;
          configured: boolean;
          communityName?: string;
          description?: string;
          whatsappInviteUrl?: string;
        };
      }
      // Explicit 403/400 from server means payment is NOT verified LUNAS — never bypass!
      if (resp.status === 403 || resp.status === 400) {
        return { unlocked: false, configured: false };
      }
    }
  } catch {
    // Fallback to Firestore token verification below when deployed statically
  }

  try {
    const ticket = await fetchRegistrationTicket(accessToken);
    if (!ticket) {
      return { unlocked: false, configured: false };
    }
    // STRICT SECURITY: Community invite ONLY unlocks after admin officially verifies payment as LUNAS
    const eligible = ticket.paymentStatus === 'lunas';
    if (!eligible) {
      return { unlocked: false, configured: false };
    }
    // Strict per-event WhatsApp group isolation: NEVER share Jambi's private group link with Palembang/other cities
    let eventProgram: Program | null = null;
    try {
      const progSnap = await getDoc(doc(db, 'programs', ticket.programId));
      if (progSnap.exists()) {
        eventProgram = progSnap.data() as Program;
      }
    } catch {
      eventProgram = null;
    }
    const perProgramUrl = (eventProgram?.whatsappGroupUrl || '').trim();
    const isJambiFlagship = !ticket.programId || ticket.programId === DEFAULT_PROGRAM.id;
    const resolvedUrl =
      perProgramUrl ||
      (isJambiFlagship && DEFAULT_COMMUNITY_SETTINGS.isActive
        ? DEFAULT_COMMUNITY_SETTINGS.whatsappInviteUrl.trim()
        : '');
    const configured = Boolean(resolvedUrl);
    return {
      unlocked: true,
      configured,
      communityName: eventProgram?.name
        ? `Grup Peserta ${eventProgram.name}`
        : DEFAULT_COMMUNITY_SETTINGS.communityName,
      description: DEFAULT_COMMUNITY_SETTINGS.description,
      whatsappInviteUrl: resolvedUrl,
    };
  } catch {
    return { unlocked: false, configured: false };
  }
}

// =========================================================================
// ADMIN BOOTSTRAP, AUDIT LOGS, AND MANAGEMENT OPERATIONS
// =========================================================================
export async function logAdminAudit(
  action: string,
  targetType: string,
  targetId: string,
  details: string,
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) return;
  const logId = makeClientId('audit');
  const path = `audit_logs/${logId}`;
  try {
    await setDoc(doc(db, 'audit_logs', logId), {
      id: logId,
      adminUid: user.uid,
      adminEmail: user.email,
      action: action.slice(0, 100),
      targetType: targetType.slice(0, 60),
      targetId: targetId.slice(0, 140),
      details: details.slice(0, 1200),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function bootstrapAdminEnvironment(): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) return;

  // Ensure admin profile doc exists
  const adminRef = doc(db, 'admins', user.uid);
  try {
    const adminSnap = await getDoc(adminRef);
    if (!adminSnap.exists()) {
      await setDoc(adminRef, {
        uid: user.uid,
        email: user.email,
        name: user.displayName || user.email.split('@')[0],
        role: 'super_admin',
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      } satisfies AdminUserRecord);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `admins/${user.uid}`);
  }

  // Ensure default program exists and sync legacy schedule date if still untouched
  const progRef = doc(db, 'programs', DEFAULT_PROGRAM.id);
  try {
    const progSnap = await getDoc(progRef);
    if (!progSnap.exists()) {
      await setDoc(progRef, {
        ...DEFAULT_PROGRAM,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingProg = progSnap.data() as Partial<Program>;
      const progPatch: Record<string, unknown> = {};
      if (isLegacyProgramDateLabel(existingProg.dateLabel)) {
        progPatch.dateLabel = DEFAULT_PROGRAM.dateLabel;
      }
      if (existingProg.startDateIso === LEGACY_PROGRAM_START_ISO) {
        progPatch.startDateIso = DEFAULT_PROGRAM.startDateIso;
      }
      if (existingProg.endDateIso && LEGACY_PROGRAM_END_ISOS.has(existingProg.endDateIso)) {
        progPatch.endDateIso = DEFAULT_PROGRAM.endDateIso;
      }
      if (Object.keys(progPatch).length > 0) {
        await updateDoc(progRef, {
          ...progPatch,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `programs/${DEFAULT_PROGRAM.id}`);
  }

  // Ensure Palembang 2027 multi-city program exists & is migrated to V8 Feb 2–4 2027 in Firestore (never touches Jambi or participant records)
  const palRef = doc(db, 'programs', DEFAULT_PALEMBANG_PROGRAM.id);
  try {
    const palSnap = await getDoc(palRef);
    if (!palSnap.exists()) {
      await setDoc(palRef, {
        ...DEFAULT_PALEMBANG_PROGRAM,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingPal = palSnap.data() as Partial<Program>;
      const palPatch: Record<string, unknown> = {};
      if ((existingPal.slug || '').trim() === PALEMBANG_LEGACY_PROGRAM_SLUG) {
        palPatch.slug = DEFAULT_PALEMBANG_PROGRAM.slug;
      }
      if (
        isLegacyPalembangDateLabel(existingPal.dateLabel) ||
        existingPal.startDateIso === '2027-01-01T08:00:00+07:00'
      ) {
        palPatch.dateLabel = DEFAULT_PALEMBANG_PROGRAM.dateLabel;
        palPatch.startDateIso = DEFAULT_PALEMBANG_PROGRAM.startDateIso;
        palPatch.endDateIso = DEFAULT_PALEMBANG_PROGRAM.endDateIso;
        palPatch.durationLabel = DEFAULT_PALEMBANG_PROGRAM.durationLabel;
        palPatch.daySchedules = DEFAULT_PALEMBANG_PROGRAM.daySchedules;
        palPatch.facilities = DEFAULT_PALEMBANG_PROGRAM.facilities;
        palPatch.fridayBreakNote = '';
      }
      if (isLegacyV6PalembangPromoConfig(existingPal.promoConfig)) {
        palPatch.promoConfig = DEFAULT_PALEMBANG_PROGRAM.promoConfig;
      }
      if ((existingPal.bannerUrl || '').trim() === PALEMBANG_LEGACY_JAN_BANNER_URL) {
        palPatch.bannerUrl = '';
      }
      if (!Array.isArray(existingPal.hotelGallery) || existingPal.hotelGallery.length === 0) {
        palPatch.hotelGallery = DEFAULT_PALEMBANG_PROGRAM.hotelGallery;
      }
      if (existingPal.whatsappMessage?.includes('1–3 Januari 2027')) {
        palPatch.whatsappMessage = DEFAULT_PALEMBANG_PROGRAM.whatsappMessage;
      }
      if (
        existingPal.seoTitle === 'Pelatihan AI Palembang 2027 | SAKITA Intensive AI Bootcamp' ||
        existingPal.seoDescription?.includes('1–3 Januari 2027')
      ) {
        palPatch.seoTitle = DEFAULT_PALEMBANG_PROGRAM.seoTitle;
        palPatch.seoDescription = DEFAULT_PALEMBANG_PROGRAM.seoDescription;
      }
      if (Object.keys(palPatch).length > 0) {
        await updateDoc(palRef, {
          ...palPatch,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    console.warn(`Non-fatal Palembang bootstrap warning (${DEFAULT_PALEMBANG_PROGRAM.id}):`, error);
  }

  // Ensure Merangin Free Zoom Class exists in Firestore (never touches Jambi or Palembang)
  const merRef = doc(db, 'programs', DEFAULT_MERANGIN_FREE_CLASS.id);
  try {
    const merSnap = await getDoc(merRef);
    if (!merSnap.exists()) {
      await setDoc(merRef, {
        ...DEFAULT_MERANGIN_FREE_CLASS,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingMer = merSnap.data() as Partial<Program>;
      const merPatch: Record<string, unknown> = {};
      if (!existingMer.bannerUrl) {
        merPatch.bannerUrl = DEFAULT_MERANGIN_FREE_CLASS.bannerUrl;
      }
      if (!existingMer.freeBonusCoverUrl) {
        merPatch.freeBonusCoverUrl = DEFAULT_MERANGIN_FREE_CLASS.freeBonusCoverUrl;
      }
      if (existingMer.status === 'draft' && (!existingMer.bannerUrl || !existingMer.freeBonusCoverUrl)) {
        merPatch.status = 'open';
      }
      if (Object.keys(merPatch).length > 0) {
        await updateDoc(merRef, {
          ...merPatch,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    console.warn(`Non-fatal Merangin bootstrap warning (${DEFAULT_MERANGIN_FREE_CLASS.id}):`, error);
  }

  // Ensure default mentors (Ahmad Mahbubi AN & Bunda Yasir, S.Kom.) exist in Firestore
  for (const officialMentor of DEFAULT_TRAINERS) {
    const trainerRef = doc(db, 'trainers', officialMentor.id);
    try {
      const trainerSnap = await getDoc(trainerRef);
      if (!trainerSnap.exists()) {
        const seedDoc = buildTrainerFirestorePayload(officialMentor);
        await setDoc(trainerRef, {
          ...seedDoc,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (officialMentor.id === DEFAULT_PRIMARY_TRAINER.id) {
        const rawTrainer = trainerSnap.data() as Record<string, unknown>;
        const profileMap =
          rawTrainer.profile && typeof rawTrainer.profile === 'object'
            ? (rawTrainer.profile as Record<string, unknown>)
            : {};
        const hasLegacyFlatShape = !rawTrainer.profile || !rawTrainer.content || !rawTrainer.layout;
        const missingPhoto = !String(rawTrainer.photoUrl || '').trim();
        const hasLegacyV1Roles =
          String(profileMap.eyebrow || '') === 'MEET YOUR TRAINER' ||
          String(profileMap.titlePrimary || '') === 'AI Practitioner & Education Innovator';
        if (hasLegacyFlatShape || missingPhoto || hasLegacyV1Roles) {
          const normalized = normalizeTrainerProfile(rawTrainer, DEFAULT_PRIMARY_TRAINER.id);
          const migrated = buildTrainerFirestorePayload(normalized);
          await setDoc(trainerRef, {
            ...migrated,
            createdAt: rawTrainer.createdAt ?? serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
    } catch (error) {
      console.warn(`Non-fatal trainer bootstrap warning (${officialMentor.id}):`, error);
    }
  }

  // Ensure the 4 official published SAKITA demo apps exist & have live URLs/screenshots (zero duplicates)
  try {
    await seedDefaultDemoApps();
  } catch (error) {
    console.warn('Non-fatal demo apps bootstrap warning:', error);
  }

  // Ensure default settings docs exist
  const settingsSeeds: Array<{ col: string; data: Record<string, unknown> }> = [
    { col: 'website_settings', data: { ...DEFAULT_WEBSITE_SETTINGS, updatedAt: serverTimestamp() } },
    { col: 'bank_settings', data: { ...DEFAULT_BANK_SETTINGS, updatedAt: serverTimestamp() } },
    { col: 'community_settings', data: { ...DEFAULT_COMMUNITY_SETTINGS, updatedAt: serverTimestamp() } },
    { col: 'notification_settings', data: { ...DEFAULT_NOTIFICATION_SETTINGS, updatedAt: serverTimestamp() } },
  ];

  for (const seed of settingsSeeds) {
    const ref = doc(db, seed.col, 'default');
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, seed.data);
      } else {
        const existingData = snap.data() as Record<string, unknown>;
        if (seed.col === 'website_settings') {
          const patch: Record<string, unknown> = {};
          if (isLegacyWhatsappNumber(String(existingData.whatsappNumber || ''))) {
            patch.whatsappNumber = DEFAULT_WEBSITE_SETTINGS.whatsappNumber;
          }
          if (LEGACY_HERO_HEADLINES.has(String(existingData.heroHeadline || '').trim())) {
            patch.heroHeadline = DEFAULT_WEBSITE_SETTINGS.heroHeadline;
          }
          if (LEGACY_HERO_SUBHEADLINES.has(String(existingData.heroSubheadline || '').trim())) {
            patch.heroSubheadline = DEFAULT_WEBSITE_SETTINGS.heroSubheadline;
            patch.heroDescription = DEFAULT_WEBSITE_SETTINGS.heroDescription;
            patch.tagline = DEFAULT_WEBSITE_SETTINGS.tagline;
          }
          if (!Array.isArray(existingData.hotelGallery) || existingData.hotelGallery.length === 0) {
            patch.hotelGallery = OFFICIAL_HOTEL_GALLERY;
          }
          const faqCheck = mergeAdminFaqSlots(existingData.faqs as FaqItem[] | undefined);
          if (faqCheck.changed) {
            patch.faqs = faqCheck.faqs;
          }
          if (Object.keys(patch).length > 0) {
            await updateDoc(ref, { ...patch, updatedAt: serverTimestamp() });
          }
        } else if (
          seed.col === 'notification_settings' &&
          isLegacyWhatsappNumber(String(existingData.adminWhatsapp || ''))
        ) {
          await updateDoc(ref, {
            adminWhatsapp: DEFAULT_NOTIFICATION_SETTINGS.adminWhatsapp,
            updatedAt: serverTimestamp(),
          });
        } else if (
          seed.col === 'community_settings' &&
          !String(existingData.whatsappInviteUrl || '').trim()
        ) {
          await updateDoc(ref, {
            whatsappInviteUrl: DEFAULT_COMMUNITY_SETTINGS.whatsappInviteUrl,
            isActive: true,
            updatedAt: serverTimestamp(),
          });
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${seed.col}/default`);
    }
  }

  // Sync community & notification configs to Express server for secure token-gated unlocks
  try {
    const [commSnap, notifSnap, adminsSnap] = await Promise.all([
      getDoc(doc(db, 'community_settings', 'default')),
      getDoc(doc(db, 'notification_settings', 'default')),
      getDocs(collection(db, 'admins')),
    ]);
    const headers = await getAdminAuthHeaders();
    const extraAdminEmails = adminsSnap.docs
      .map((d) => d.data() as AdminUserRecord)
      .filter((a) => a.active)
      .map((a) => a.email);

    await fetch('/api/admin/sync-runtime', {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        community: commSnap.exists() ? commSnap.data() : DEFAULT_COMMUNITY_SETTINGS,
        notifications: notifSnap.exists() ? notifSnap.data() : DEFAULT_NOTIFICATION_SETTINGS,
        extraAdminEmails,
      }),
    });
  } catch (err) {
    console.warn('Runtime sync warning:', err);
  }
}

export async function verifyPaymentAction(params: {
  payment: Payment;
  registration: Registration;
  program: Program;
  decision: 'lunas' | 'ditolak' | 'minta_bukti_ulang';
  reason?: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) throw new Error('Autentikasi admin diperlukan.');

  const { payment, registration, program, decision } = params;
  const reason = (params.reason || '').trim().slice(0, 500);
  const nowIso = new Date().toISOString();

  const payRef = doc(db, 'payments', payment.id);
  const regRef = doc(db, 'registrations', registration.id);
  const ticketRef = doc(db, 'registration_tickets', registration.accessToken);
  const progRef = doc(db, 'programs', program.id);

  try {
    await runTransaction(db, async (tx) => {
      const progSnap = await tx.get(progRef);
      const regSnap = await tx.get(regRef);
      if (!progSnap.exists() || !regSnap.exists()) {
        throw new Error('Data program atau peserta tidak ditemukan.');
      }

      const currProg = progSnap.data() as Program;
      const currReg = regSnap.data() as Registration;
      const prevStatus = currReg.paymentStatus;

      let nextConfirmed = currProg.confirmedCount;
      let nextReserved = currProg.reservedCount;

      if (decision === 'lunas' && prevStatus !== 'lunas') {
        if (prevStatus === 'menunggu_verifikasi' || prevStatus === 'minta_bukti_ulang') {
          nextReserved = Math.max(0, nextReserved - 1);
        }
        nextConfirmed = Math.min(currProg.quota, nextConfirmed + 1);
      } else if (decision === 'ditolak') {
        if (prevStatus === 'menunggu_verifikasi' || prevStatus === 'minta_bukti_ulang') {
          nextReserved = Math.max(0, nextReserved - 1);
        } else if (prevStatus === 'lunas') {
          nextConfirmed = Math.max(0, nextConfirmed - 1);
        }
      } else if (decision === 'minta_bukti_ulang') {
        // Keep seat reserved while participant re-uploads proof; if previously lunas, move back to reserved
        if (prevStatus === 'lunas') {
          nextConfirmed = Math.max(0, nextConfirmed - 1);
          nextReserved = Math.min(currProg.quota - nextConfirmed, nextReserved + 1);
        }
      }

      tx.update(payRef, {
        verificationStatus: decision,
        verifiedBy: user.email,
        verifiedAt: nowIso,
        rejectionReason: decision === 'lunas' ? '' : reason,
        updatedAt: serverTimestamp(),
      });

      tx.update(regRef, {
        paymentStatus: decision,
        registrationStatus: decision === 'ditolak' ? 'pending_payment' : 'active',
        rejectionReason: decision === 'lunas' ? '' : reason,
        updatedAt: serverTimestamp(),
      });

      tx.update(ticketRef, {
        paymentStatus: decision,
        registrationStatus: decision === 'ditolak' ? 'pending_payment' : 'active',
        rejectionReason: decision === 'lunas' ? '' : reason,
        updatedAt: serverTimestamp(),
      });

      tx.update(progRef, {
        confirmedCount: nextConfirmed,
        reservedCount: nextReserved,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `payments/${payment.id}`);
  }

  const actionMap = {
    lunas: 'KONFIRMASI_LUNAS',
    ditolak: 'TOLAK_PEMBAYARAN',
    minta_bukti_ulang: 'MINTA_BUKTI_ULANG',
  };
  await logAdminAudit(
    actionMap[decision],
    'payment',
    payment.id,
    `Registrasi ${registration.registrationNumber} (${registration.fullName}) diubah ke ${decision}${reason ? ` — Alasan: ${reason}` : ''}`,
  );

  // Send confirmation email if verified LUNAS
  if (decision === 'lunas') {
    try {
      const headers = await getAdminAuthHeaders();
      const resp = await fetch('/api/notifications/dispatch-verified', {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          registrationNumber: registration.registrationNumber,
          fullName: registration.fullName,
          email: registration.email,
          programId: program.id,
          programName: program.name,
          packageName: registration.packageName,
          includesLodging: registration.includesLodging,
          dateLabel: program.dateLabel,
          location: program.location,
          whatsappGroupUrl: program.whatsappGroupUrl || '',
        }),
      });
      if (resp.ok && isJsonResponse(resp)) {
        const data = (await resp.json()) as {
          result?: {
            channel: NotificationLog['channel'];
            recipient: string;
            subject: string;
            status: NotificationLog['status'];
            attempts: number;
            errorMessage: string;
            payloadSummary: string;
          };
        };
        if (data.result) {
          const logId = makeClientId('nlog');
          await setDoc(doc(db, 'notification_logs', logId), {
            id: logId,
            eventKey: `verified:${registration.registrationNumber}:email_verified`,
            channel: data.result.channel,
            recipient: data.result.recipient.slice(0, 180),
            subject: (data.result.subject || '').slice(0, 200),
            registrationNumber: registration.registrationNumber,
            status: data.result.status,
            attempts: data.result.attempts,
            errorMessage: (data.result.errorMessage || '').slice(0, 500),
            payloadSummary: (data.result.payloadSummary || '').slice(0, 1000),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
    } catch (err) {
      console.warn('Verified notification warning:', err);
    }
  }
}

export async function updateParticipantDetails(
  registration: Registration,
  updates: Partial<
    Pick<
      Registration,
      'fullName' | 'gender' | 'whatsapp' | 'email' | 'institution' | 'position' | 'profession' | 'city' | 'province'
    >
  >,
): Promise<void> {
  const regRef = doc(db, 'registrations', registration.id);
  const ticketRef = doc(db, 'registration_tickets', registration.accessToken);
  try {
    await updateDoc(regRef, {
      ...updates,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(ticketRef, {
      fullName: updates.fullName ?? registration.fullName,
      institution: updates.institution ?? registration.institution,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `registrations/${registration.id}`);
  }
  await logAdminAudit(
    'EDIT_PESERTA',
    'registration',
    registration.id,
    `Memperbarui biodata peserta ${registration.registrationNumber} (${updates.fullName || registration.fullName})`,
  );
}

/**
 * Records admin follow-up confirmation for legacy Jambi participants affected by V4.0 schedule/package updates.
 * Strictly NEVER modifies historical payment amount, package, or lodging rights.
 */
export async function updateAdminConfirmationStatus(
  registration: Registration,
  status: 'none' | 'needs_confirmation' | 'confirmed',
  note: string,
): Promise<void> {
  const regRef = doc(db, 'registrations', registration.id);
  const cleanNote = note.trim().slice(0, 500);
  try {
    await updateDoc(regRef, {
      adminConfirmationStatus: status,
      adminConfirmationNote: cleanNote,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `registrations/${registration.id}`);
  }
  await logAdminAudit(
    'KONFIRMASI_PERUBAHAN_PESERTA',
    'registration',
    registration.id,
    `Status konfirmasi perubahan jadwal/paket ${registration.registrationNumber}: ${status}${cleanNote ? ` — ${cleanNote}` : ''}`,
  );
}

export async function cancelRegistrationAction(registration: Registration): Promise<void> {
  const regRef = doc(db, 'registrations', registration.id);
  const ticketRef = doc(db, 'registration_tickets', registration.accessToken);
  const progRef = doc(db, 'programs', registration.programId);

  try {
    await runTransaction(db, async (tx) => {
      const progSnap = await tx.get(progRef);
      const regSnap = await tx.get(regRef);
      if (!progSnap.exists() || !regSnap.exists()) return;

      const prog = progSnap.data() as Program;
      const currReg = regSnap.data() as Registration;
      if (currReg.registrationStatus === 'cancelled') return;

      let nextConfirmed = prog.confirmedCount;
      let nextReserved = prog.reservedCount;
      let nextWaitlist = prog.waitlistCount;

      if (currReg.paymentStatus === 'lunas') {
        nextConfirmed = Math.max(0, nextConfirmed - 1);
      } else if (currReg.paymentStatus === 'menunggu_verifikasi' || currReg.paymentStatus === 'minta_bukti_ulang') {
        nextReserved = Math.max(0, nextReserved - 1);
      } else if (currReg.paymentStatus === 'daftar_tunggu') {
        nextWaitlist = Math.max(0, nextWaitlist - 1);
      }

      tx.update(regRef, {
        registrationStatus: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      tx.update(ticketRef, {
        registrationStatus: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      tx.update(progRef, {
        confirmedCount: nextConfirmed,
        reservedCount: nextReserved,
        waitlistCount: nextWaitlist,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `registrations/${registration.id}`);
  }

  await logAdminAudit(
    'BATALKAN_PENDAFTARAN',
    'registration',
    registration.id,
    `Membatalkan pendaftaran ${registration.registrationNumber} (${registration.fullName}) dan melepaskan kursi.`,
  );
}

export async function saveProgram(
  program: Program,
  isNew: boolean,
  allPrograms?: Program[],
): Promise<void> {
  const ref = doc(db, 'programs', program.id);
  const cleanSlug =
    program.slug
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 100) || program.id.toLowerCase();

  const cleanFacilities = (program.facilities || [])
    .map((f) => f.trim())
    .filter(Boolean)
    .slice(0, 30);

  const cleanCurriculum = (program.curriculum || [])
    .filter((item) => item.title.trim().length > 0)
    .slice(0, 30)
    .map((item, idx) => ({
      number: (item.number || String(idx + 1).padStart(2, '0')).trim().slice(0, 10),
      icon: (item.icon || 'LayoutDashboard').trim().slice(0, 40),
      title: item.title.trim().slice(0, 160),
      description: item.description.trim().slice(0, 600),
      benefit: item.benefit.trim().slice(0, 400),
    }));

  const cleanTargetAudience = (program.targetAudience || [])
    .filter((item) => item.role.trim().length > 0)
    .slice(0, 12)
    .map((item) => ({
      role: item.role.trim().slice(0, 120),
      desc: item.desc.trim().slice(0, 400),
    }));

  const cleanMentorIds = (program.mentorIds || [])
    .map((id) => id.trim())
    .filter((id) => /^[a-z0-9_-]{3,100}$/i.test(id))
    .slice(0, 12);

  const rawPromo = program.promoConfig || DEFAULT_INACTIVE_PROMO_CONFIG;
  const cleanPromoConfig = {
    enabled: Boolean(rawPromo.enabled),
    status: (
      rawPromo.status === 'active' ||
      rawPromo.status === 'paused' ||
      rawPromo.status === 'ended'
        ? rawPromo.status
        : 'auto'
    ) as 'auto' | 'active' | 'paused' | 'ended',
    name: (rawPromo.name || 'EARLY BIRD SPECIAL').trim().slice(0, 80),
    title: (rawPromo.title || 'Daftar Lebih Awal, Hemat Lebih Banyak!').trim().slice(0, 160),
    description: (rawPromo.description || '').trim().slice(0, 400),
    normalPriceNotice: (rawPromo.normalPriceNotice || '').trim().slice(0, 200),
    termsNotice: (rawPromo.termsNotice || '').trim().slice(0, 500),
    ctaLabel: (rawPromo.ctaLabel || 'Amankan Harga Early Bird Sekarang').trim().slice(0, 100),
    startDate: (rawPromo.startDate || '').trim().slice(0, 20),
    endDate: (rawPromo.endDate || '').trim().slice(0, 20),
    endTime: (rawPromo.endTime || '23:59:59').trim().slice(0, 12),
    timezone: (rawPromo.timezone || 'Asia/Jakarta').trim().slice(0, 40),
    showCountdown: rawPromo.showCountdown !== false,
    showStrikethrough: rawPromo.showStrikethrough !== false,
    showSavings: rawPromo.showSavings !== false,
  };

  const cleanPackages = (program.packages || [])
    .filter((pkg) => pkg.name.trim().length >= 2)
    .slice(0, 6)
    .map((pkg, idx) => {
      const rawCode = (pkg.code || pkg.name)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '_')
        .replace(/_+/g, '_')
        .replace(/^_|_$/g, '')
        .slice(0, 40);
      const code = rawCode.length >= 2 ? rawCode : `paket_${idx + 1}`;
      const basePrice = Math.max(0, Math.min(500000000, Math.round(Number(pkg.price) || 0)));
      const normalPrice = Math.max(
        0,
        Math.min(
          500000000,
          Math.round(
            typeof pkg.normalPrice === 'number' && !Number.isNaN(pkg.normalPrice)
              ? pkg.normalPrice
              : basePrice,
          ),
        ),
      );
      const promoPrice = Math.max(
        0,
        Math.min(
          500000000,
          Math.round(
            typeof pkg.promoPrice === 'number' && !Number.isNaN(pkg.promoPrice)
              ? pkg.promoPrice
              : basePrice,
          ),
        ),
      );
      return {
        code,
        name: pkg.name.trim().slice(0, 80),
        price: cleanPromoConfig.enabled ? promoPrice : normalPrice,
        normalPrice,
        promoPrice,
        includesLodging: Boolean(pkg.includesLodging),
        lodgingShortLabel: (pkg.lodgingShortLabel || '').trim().slice(0, 120),
        lodgingDetailLabel: (pkg.lodgingDetailLabel || pkg.lodgingShortLabel || '').trim().slice(0, 400),
        highlightLabel: (pkg.highlightLabel || '').trim().slice(0, 80),
        ctaLabel: (pkg.ctaLabel || `Pilih ${pkg.name.trim()}`).trim().slice(0, 80),
        accent: (pkg.accent === 'gold' ? 'gold' : 'cyan') as 'cyan' | 'gold',
        confirmedFacilities: (pkg.confirmedFacilities || [])
          .map((item) => item.trim().slice(0, 180))
          .filter(Boolean)
          .slice(0, 12),
      };
    });

  const cleanDaySchedules = (program.daySchedules || [])
    .filter((d) => d.dayLabel.trim().length > 0 || d.focusTitle.trim().length > 0)
    .slice(0, 14)
    .map((d, idx) => ({
      dayLabel: (d.dayLabel || `Hari ${idx + 1}`).trim().slice(0, 30),
      dateNote: (d.dateNote || '').trim().slice(0, 60),
      focusTitle: (d.focusTitle || '').trim().slice(0, 160),
      summary: (d.summary || '').trim().slice(0, 600),
      highlights: (d.highlights || [])
        .map((h) => h.trim().slice(0, 200))
        .filter(Boolean)
        .slice(0, 8),
    }));

  const rawWaGroup = (program.whatsappGroupUrl || '').trim().slice(0, 500);
  if (rawWaGroup && !isSafeHttpUrl(rawWaGroup)) {
    throw new Error('Link grup WhatsApp program harus diawali dengan https:// atau http://.');
  }

  const isFreeProgram =
    Boolean(program.isFree) || program.programType === 'free_zoom_class';
  const validProgramTypes: ProgramType[] = [
    'free_zoom_class',
    'online_intensive_class',
    'offline_intensive_bootcamp',
    'specialized_ai_class',
    'corporate_institutional_training',
  ];
  const resolvedProgramType: ProgramType | undefined =
    program.programType && validProgramTypes.includes(program.programType)
      ? program.programType
      : isFreeProgram
        ? 'free_zoom_class'
        : undefined;
  const validFreeRedirectModes: FreeRedirectMode[] = [
    'form',
    'whatsapp',
    'confirmation',
    'external',
  ];
  const resolvedFreeRedirectMode: FreeRedirectMode | undefined =
    program.freeRedirectMode && validFreeRedirectModes.includes(program.freeRedirectMode)
      ? program.freeRedirectMode
      : isFreeProgram
        ? 'form'
        : undefined;
  const rawFreeRedirectUrl = (program.freeRedirectUrl || '').trim().slice(0, 500);
  if (rawFreeRedirectUrl && !isSafeHttpUrl(rawFreeRedirectUrl)) {
    throw new Error('Link tujuan pendaftaran kelas gratis harus diawali https:// atau http://.');
  }
  const rawFreeZoomPrivateUrl = (program.freeZoomPrivateUrl || '').trim().slice(0, 500);
  if (rawFreeZoomPrivateUrl && !isSafeHttpUrl(rawFreeZoomPrivateUrl)) {
    throw new Error('Link Zoom privat harus diawali https:// atau http://.');
  }
  const rawFreeBonusCoverUrl = (program.freeBonusCoverUrl || '').trim().slice(0, 500);
  if (rawFreeBonusCoverUrl && !isSafeImageUrl(rawFreeBonusCoverUrl)) {
    throw new Error('URL cover e-book tidak valid.');
  }

  const cleanFreeMarketingNarrative = (program.freeMarketingNarrative || [])
    .map((line) => String(line || '').trim().slice(0, 600))
    .filter((line) => line.length > 0)
    .slice(0, 15);
  const cleanFreeExampleApps = (program.freeExampleApps || [])
    .map((item) => String(item || '').trim().slice(0, 160))
    .filter((item) => item.length > 0)
    .slice(0, 20);
  const cleanFreeBonusPoints = (program.freeBonusPoints || [])
    .map((item) => String(item || '').trim().slice(0, 200))
    .filter((item) => item.length > 0)
    .slice(0, 15);
  const cleanFreeFaqs = (program.freeFaqs || [])
    .filter((f) => f && f.question?.trim() && f.answer?.trim())
    .slice(0, 15)
    .map((f) => ({
      question: f.question.trim().slice(0, 240),
      answer: f.answer.trim().slice(0, 800),
    }));

  const lowestPackagePrice = isFreeProgram
    ? 0
    : cleanPackages.length > 0
      ? Math.min(...cleanPackages.map((p) => p.price))
      : Math.max(0, Math.min(500000000, Number(program.price) || 0));

  const cleanHotelGallery = (program.hotelGallery || [])
    .filter((item) => item && typeof item.url === 'string' && item.url.trim().length > 0 && isSafeImageUrl(item.url))
    .slice(0, 12)
    .map((item) => ({
      url: item.url.trim().slice(0, 500),
      caption: (item.caption || '').trim().slice(0, 200),
    }));

  const payload = {
    slug: cleanSlug.length >= 3 ? cleanSlug : `${cleanSlug}-prog`,
    name: program.name.trim().slice(0, 180),
    batchLabel: program.batchLabel.trim().slice(0, 80),
    category: (program.category || '').trim().slice(0, 100),
    format:
      program.format === 'online' || program.format === 'hybrid' ? program.format : 'offline',
    eventType: (program.eventType || '').trim().slice(0, 80),
    description: program.description.trim().slice(0, 2000),
    dateLabel: program.dateLabel.trim().slice(0, 100),
    startDateIso: program.startDateIso.trim().slice(0, 40),
    endDateIso: program.endDateIso.trim().slice(0, 40),
    durationLabel: program.durationLabel.trim().slice(0, 60),
    location: program.location.trim().slice(0, 200),
    price: lowestPackagePrice,
    quota: Math.max(1, Math.min(5000, Number(program.quota) || 1)),
    reservationHours: Math.max(1, Math.min(720, Number(program.reservationHours) || 48)),
    projectCount: isFreeProgram
      ? Math.max(0, Math.min(100, Number(program.projectCount) || 0))
      : Math.max(1, Math.min(100, Number(program.projectCount) || cleanCurriculum.length || 1)),
    targetRevenue: isFreeProgram ? 0 : Math.max(0, Number(program.targetRevenue) || 0),
    status: program.status,
    isFeatured: isFreeProgram || program.status === 'draft' ? false : Boolean(program.isFeatured),
    mentorIds: cleanMentorIds,
    packages: isFreeProgram ? [] : cleanPackages,
    promoConfig: isFreeProgram
      ? { ...DEFAULT_INACTIVE_PROMO_CONFIG, enabled: false }
      : cleanPromoConfig,
    daySchedules: cleanDaySchedules,
    facilities: cleanFacilities,
    curriculum: cleanCurriculum,
    bannerUrl: (program.bannerUrl || '').trim().slice(0, 500),
    headline: (program.headline || '').trim().slice(0, 240),
    subheadline: (program.subheadline || '').trim().slice(0, 300),
    targetAudience: cleanTargetAudience,
    whatsappGroupUrl: rawWaGroup,
    seoTitle: (program.seoTitle || '').trim().slice(0, 160),
    seoDescription: (program.seoDescription || '').trim().slice(0, 320),
    ...(resolvedProgramType ? { programType: resolvedProgramType } : {}),
    isFree: isFreeProgram,
    learningTrackId: (program.learningTrackId || '').trim().slice(0, 100),
    ...(resolvedFreeRedirectMode ? { freeRedirectMode: resolvedFreeRedirectMode } : {}),
    freeRedirectUrl: rawFreeRedirectUrl,
    freeTimeLabel: (program.freeTimeLabel || '').trim().slice(0, 120),
    freeTargetAudience: (program.freeTargetAudience || '').trim().slice(0, 300),
    freeAccessNote: (program.freeAccessNote || '').trim().slice(0, 500),
    city: (program.city || '').trim().slice(0, 120),
    hotelGallery: cleanHotelGallery,
    contactWhatsapp: (program.contactWhatsapp || '').trim().slice(0, 30),
    whatsappMessage: (program.whatsappMessage || '').trim().slice(0, 600),
    fridayBreakNote: (program.fridayBreakNote || '').trim().slice(0, 400),
    theme: (program.theme || '').trim().slice(0, 240),
    regionLabel: (program.regionLabel || '').trim().slice(0, 120),
    showQuota: Boolean(program.showQuota),
    freeMarketingNarrative: cleanFreeMarketingNarrative,
    freeSyllabusNote: (program.freeSyllabusNote || '').trim().slice(0, 500),
    freeExampleApps: cleanFreeExampleApps,
    freeBonusTitle: (program.freeBonusTitle || '').trim().slice(0, 200),
    freeBonusSubtitle: (program.freeBonusSubtitle || '').trim().slice(0, 240),
    freeBonusPoints: cleanFreeBonusPoints,
    freeBonusAuthor: (program.freeBonusAuthor || '').trim().slice(0, 200),
    freeBonusCoverUrl: rawFreeBonusCoverUrl,
    freeBonusNote: (program.freeBonusNote || '').trim().slice(0, 400),
    freeZoomPrivateUrl: rawFreeZoomPrivateUrl,
    freeFaqs: cleanFreeFaqs,
  };

  try {
    if (isNew) {
      await setDoc(ref, {
        id: program.id,
        ...payload,
        confirmedCount: 0,
        reservedCount: 0,
        waitlistCount: 0,
        registrationSeq: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    }

    if (payload.isFeatured && allPrograms && allPrograms.length > 0) {
      const othersToUnfeature = allPrograms.filter(
        (other) => other.id !== program.id && other.isFeatured,
      );
      await Promise.all(
        othersToUnfeature.map((other) =>
          updateDoc(doc(db, 'programs', other.id), {
            isFeatured: false,
            updatedAt: serverTimestamp(),
          }),
        ),
      );
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `programs/${program.id}`);
  }

  const routePrefix = isFreeProgram ? '/kelas-gratis/' : '/pelatihan/';
  await logAdminAudit(
    isNew ? 'BUAT_PROGRAM' : 'EDIT_PROGRAM',
    'program',
    program.id,
    `${isNew ? 'Membuat' : 'Memperbarui'} program "${payload.name}" (Slug: ${routePrefix}${payload.slug}, Status: ${payload.status}${isFreeProgram ? ', Kelas Gratis' : `, Kuota: ${payload.quota}`})`,
  );
}

/**
 * Safely seeds the canonical Palembang 2027 event in 'draft' status ONLY if it does not yet exist.
 * NEVER overwrites Jambi or any existing Palembang administrator edits.
 */
export async function seedPalembangDraftProgram(): Promise<'created' | 'exists'> {
  const ref = doc(db, 'programs', DEFAULT_PALEMBANG_PROGRAM.id);
  const existing = await getDoc(ref);
  if (existing.exists()) {
    return 'exists';
  }
  await saveProgram(DEFAULT_PALEMBANG_PROGRAM, true);
  return 'created';
}

/**
 * Safely seeds the canonical Merangin Free Zoom Class in 'draft' status ONLY if it does not yet exist.
 * NEVER overwrites Jambi, Palembang, or any existing Merangin administrator edits.
 */
export async function seedMeranginFreeClassDraft(): Promise<'created' | 'exists'> {
  const ref = doc(db, 'programs', DEFAULT_MERANGIN_FREE_CLASS.id);
  const existing = await getDoc(ref);
  if (existing.exists()) {
    return 'exists';
  }
  await saveProgram(DEFAULT_MERANGIN_FREE_CLASS, true);
  return 'created';
}

export async function deleteProgram(program: Program): Promise<void> {
  const path = `programs/${program.id}`;
  try {
    await deleteDoc(doc(db, 'programs', program.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
  try {
    await logAdminAudit(
      'HAPUS_PROGRAM',
      'program',
      program.id,
      `Menghapus program pelatihan "${program.name}" (${program.slug}).`,
    );
  } catch (auditErr) {
    console.warn('Non-fatal audit log error after program delete:', auditErr);
  }
}

export async function saveWebsiteSettings(settings: WebsiteSettings): Promise<void> {
  const path = 'website_settings/default';
  try {
    await setDoc(doc(db, 'website_settings', 'default'), {
      ...settings,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
  await logAdminAudit('UPDATE_WEBSITE_SETTINGS', 'settings', 'website_settings', 'Memperbarui konten landing page & CMS SAKITA.');
}

export async function saveBankSettings(settings: BankSettings): Promise<void> {
  const path = 'bank_settings/default';
  try {
    await setDoc(doc(db, 'bank_settings', 'default'), {
      ...settings,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
  await logAdminAudit(
    'UPDATE_BANK_SETTINGS',
    'settings',
    'bank_settings',
    `Memperbarui rekening transfer (${settings.bankName || 'Belum diisi'} — Konfigurasi: ${settings.isConfigured ? 'Aktif' : 'Nonaktif'}).`,
  );
}

export async function saveCommunitySettings(settings: CommunitySettings): Promise<void> {
  const path = 'community_settings/default';
  try {
    await setDoc(doc(db, 'community_settings', 'default'), {
      ...settings,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  // Best-effort sync to Express runtime if available
  try {
    const headers = await getAdminAuthHeaders();
    const resp = await fetch('/api/admin/sync-runtime', {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ community: settings }),
    });
    if (!resp.ok && isJsonResponse(resp)) {
      const errData = (await resp.json()) as { error?: string };
      console.warn('Community runtime sync warning:', errData.error);
    }
  } catch (err) {
    console.warn('Community runtime sync skipped on static host:', err);
  }

  await logAdminAudit(
    'UPDATE_COMMUNITY_SETTINGS',
    'settings',
    'community_settings',
    `Memperbarui pengaturan komunitas "${settings.communityName}" (Aktif: ${settings.isActive ? 'Ya' : 'Tidak'}).`,
  );
}

export async function saveNotificationSettings(settings: NotificationSettings): Promise<void> {
  const path = 'notification_settings/default';
  try {
    await setDoc(doc(db, 'notification_settings', 'default'), {
      ...settings,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  // Best-effort sync to Express runtime if available
  try {
    const headers = await getAdminAuthHeaders();
    await fetch('/api/admin/sync-runtime', {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ notifications: settings }),
    });
  } catch (err) {
    console.warn('Notification runtime sync skipped on static host:', err);
  }

  await logAdminAudit(
    'UPDATE_NOTIFICATION_SETTINGS',
    'settings',
    'notification_settings',
    `Memperbarui pengaturan notifikasi admin (${settings.adminEmail}, WA: ${settings.adminWhatsapp}).`,
  );
}

function buildTrainerFirestorePayload(trainer: TrainerProfile) {
  const cleanId = trainer.id
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);
  if (cleanId.length < 3) {
    throw new Error('ID pemateri harus terdiri dari minimal 3 karakter alfanumerik.');
  }

  const fullName = trainer.fullName.trim().slice(0, 160);
  if (fullName.length < 2) {
    throw new Error('Nama lengkap pemateri wajib diisi minimal 2 karakter.');
  }

  const rawPhoto = (trainer.photoUrl || '').trim().slice(0, 500);
  if (rawPhoto && !isSafeImageUrl(rawPhoto)) {
    throw new Error('URL foto pemateri tidak valid. Gunakan unggahan file atau URL https:// yang aman.');
  }

  const cleanExpertise = (trainer.expertise || [])
    .filter((item) => item.title.trim().length > 0)
    .slice(0, 20)
    .map((item, idx) => ({
      id: (item.id || `exp-${idx + 1}`).trim().slice(0, 60),
      icon: (item.icon || 'Cpu').trim().slice(0, 40),
      title: item.title.trim().slice(0, 140),
      description: item.description.trim().slice(0, 400),
    }));

  const cleanBackground = (trainer.background || [])
    .map((b) => b.trim().slice(0, 240))
    .filter(Boolean)
    .slice(0, 25);

  const cleanTools = (trainer.tools || [])
    .map((t) => t.trim().slice(0, 80))
    .filter(Boolean)
    .slice(0, 20);

  const cleanPortfolio = (trainer.portfolio || [])
    .filter((item) => item.name.trim().length > 0)
    .slice(0, 20)
    .map((item, idx) => {
      const demoUrl = (item.demoUrl || '').trim().slice(0, 500);
      if (demoUrl && !isSafeHttpUrl(demoUrl)) {
        throw new Error(`Link demo untuk "${item.name}" harus diawali https:// atau http://.`);
      }
      const screenshotUrl = (item.screenshotUrl || '').trim().slice(0, 500);
      if (screenshotUrl && !isSafeImageUrl(screenshotUrl)) {
        throw new Error(`URL screenshot untuk "${item.name}" tidak valid.`);
      }
      return {
        id: (item.id || `port-${idx + 1}`).trim().slice(0, 60),
        name: item.name.trim().slice(0, 140),
        category: (item.category || '').trim().slice(0, 80),
        description: (item.description || '').trim().slice(0, 600),
        mainFeatures: (item.mainFeatures || [])
          .map((f) => f.trim().slice(0, 160))
          .filter(Boolean)
          .slice(0, 10),
        status: (item.status || 'Aktif').trim().slice(0, 60),
        demoUrl,
        screenshotUrl,
      };
    });

  const cleanWhyLearnPoints = (trainer.whyLearnPoints || [])
    .map((p) => p.trim().slice(0, 240))
    .filter(Boolean)
    .slice(0, 10);

  const cleanSloganLines = (trainer.sloganLines || [])
    .map((line) => line.trim().slice(0, 120))
    .filter(Boolean)
    .slice(0, 6);

  const validSectionKeys = new Set<TrainerSectionKey>(DEFAULT_TRAINER_SECTION_ORDER);
  const rawOrder = Array.isArray(trainer.sectionOrder)
    ? trainer.sectionOrder.filter((k): k is TrainerSectionKey => validSectionKeys.has(k))
    : DEFAULT_TRAINER_SECTION_ORDER;
  const cleanSectionOrder = [
    ...rawOrder,
    ...DEFAULT_TRAINER_SECTION_ORDER.filter((k) => !rawOrder.includes(k)),
  ].slice(0, 10);

  const cleanVisibility = {
    expertise: Boolean(trainer.sectionVisibility?.expertise ?? true),
    background: Boolean(trainer.sectionVisibility?.background ?? true),
    tools: Boolean(trainer.sectionVisibility?.tools ?? true),
    portfolio: Boolean(trainer.sectionVisibility?.portfolio ?? true),
    whyLearn: Boolean(trainer.sectionVisibility?.whyLearn ?? true),
    statement: Boolean(trainer.sectionVisibility?.statement ?? true),
    slogan: Boolean(trainer.sectionVisibility?.slogan ?? true),
    cta: Boolean(trainer.sectionVisibility?.cta ?? true),
  };

  return {
    id: cleanId,
    isPrimary: Boolean(trainer.isPrimary),
    isPublished: Boolean(trainer.isPublished),
    displayOrder: Math.max(0, Math.min(1000, Math.round(Number(trainer.displayOrder) || 1))),
    fullName,
    photoUrl: rawPhoto,
    profile: {
      eyebrow: (trainer.eyebrow || '').trim().slice(0, 80),
      sectionSubtitle: (trainer.sectionSubtitle || '').trim().slice(0, 160),
      roleBadge: (trainer.roleBadge || '').trim().slice(0, 60),
      titlePrimary: (trainer.titlePrimary || '').trim().slice(0, 180),
      titleSecondary: (trainer.titleSecondary || '').trim().slice(0, 180),
      pillarsLabel: (trainer.pillarsLabel || '').trim().slice(0, 180),
      headline: (trainer.headline || '').trim().slice(0, 240),
      subheadline: (trainer.subheadline || '').trim().slice(0, 500),
      bio: (trainer.bio || '').trim().slice(0, 6000),
      expertiseTitle: (trainer.expertiseTitle || '').trim().slice(0, 120),
      expertiseSubtitle: (trainer.expertiseSubtitle || '').trim().slice(0, 180),
      backgroundTitle: (trainer.backgroundTitle || '').trim().slice(0, 120),
      backgroundSubtitle: (trainer.backgroundSubtitle || '').trim().slice(0, 180),
      toolsTitle: (trainer.toolsTitle || '').trim().slice(0, 140),
      toolsDisclaimer: (trainer.toolsDisclaimer || '').trim().slice(0, 500),
      portfolioTitle: (trainer.portfolioTitle || '').trim().slice(0, 140),
      portfolioSubtitle: (trainer.portfolioSubtitle || '').trim().slice(0, 200),
      whyLearnTitle: (trainer.whyLearnTitle || '').trim().slice(0, 180),
      whyLearnNarrative: (trainer.whyLearnNarrative || '').trim().slice(0, 1000),
      personalStatement: (trainer.personalStatement || '').trim().slice(0, 1200),
      personalStatementAuthor: (trainer.personalStatementAuthor || '').trim().slice(0, 160),
      sloganEnglish: (trainer.sloganEnglish || '').trim().slice(0, 180),
      ctaHeadline: (trainer.ctaHeadline || '').trim().slice(0, 240),
      ctaSubheadline: (trainer.ctaSubheadline || '').trim().slice(0, 400),
      ctaButtonLabel: (trainer.ctaButtonLabel || '').trim().slice(0, 100),
    },
    content: {
      expertise: cleanExpertise,
      background: cleanBackground,
      tools: cleanTools,
      portfolio: cleanPortfolio,
      whyLearnPoints: cleanWhyLearnPoints,
      sloganLines: cleanSloganLines,
    },
    layout: {
      sectionVisibility: cleanVisibility,
      sectionOrder: cleanSectionOrder,
    },
  };
}

export async function saveTrainerProfile(
  trainer: TrainerProfile,
  isNew: boolean,
  allTrainers?: TrainerProfile[],
): Promise<void> {
  const serialized = buildTrainerFirestorePayload(trainer);
  const cleanId = serialized.id;

  const ref = doc(db, 'trainers', cleanId);
  let actualOp: OperationType = isNew ? OperationType.CREATE : OperationType.UPDATE;
  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      actualOp = OperationType.CREATE;
      await setDoc(ref, {
        ...serialized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      actualOp = OperationType.UPDATE;
      const existingData = existingSnap.data() as Record<string, unknown>;
      await setDoc(ref, {
        ...serialized,
        createdAt: existingData.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (serialized.isPrimary && allTrainers && allTrainers.length > 0) {
      const othersToDemote = allTrainers.filter(
        (other) => other.id !== cleanId && other.isPrimary,
      );
      await Promise.all(
        othersToDemote.map(async (other) => {
          const otherRef = doc(db, 'trainers', other.id);
          const otherSnap = await getDoc(otherRef);
          if (!otherSnap.exists()) return;
          const otherExisting = otherSnap.data() as Record<string, unknown>;
          const demoted = buildTrainerFirestorePayload({ ...other, isPrimary: false });
          await setDoc(otherRef, {
            ...demoted,
            createdAt: otherExisting.createdAt ?? serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }),
      );
    }
  } catch (error) {
    handleFirestoreError(error, actualOp, `trainers/${cleanId}`);
  }

  try {
    await logAdminAudit(
      isNew ? 'TAMBAH_PEMATERI' : 'UPDATE_PEMATERI',
      'trainer',
      cleanId,
      `${isNew ? 'Menambahkan' : 'Memperbarui'} profil pemateri "${serialized.fullName}" (Utama: ${serialized.isPrimary ? 'Ya' : 'Tidak'}, Publik: ${serialized.isPublished ? 'Ya' : 'Draft'}).`,
    );
  } catch (auditErr) {
    console.warn('Non-fatal audit log error after trainer save:', auditErr);
  }
}

export async function deleteTrainerProfile(trainer: TrainerProfile): Promise<void> {
  const path = `trainers/${trainer.id}`;
  try {
    await deleteDoc(doc(db, 'trainers', trainer.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
  try {
    await logAdminAudit(
      'HAPUS_PEMATERI',
      'trainer',
      trainer.id,
      `Menghapus profil pemateri "${trainer.fullName}".`,
    );
  } catch (auditErr) {
    console.warn('Non-fatal audit log error after trainer delete:', auditErr);
  }
}

function buildDemoAppFirestorePayload(app: DemoAppItem) {
  const rawSlugSource = (app.id || app.name || '').trim().toLowerCase();
  const cleanId = rawSlugSource
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);
  if (cleanId.length < 2) {
    throw new Error('ID aplikasi harus terdiri dari minimal 2 karakter alfanumerik.');
  }

  const name = (app.name || '').trim().slice(0, 140);
  if (name.length < 2) {
    throw new Error('Nama aplikasi wajib diisi minimal 2 karakter.');
  }

  // Category is optional in Smart Auto Preview flow — gracefully defaults to "Aplikasi Digital"
  const rawCategory = (app.category || '').trim().slice(0, 120);
  const category = rawCategory.length >= 2 ? rawCategory : 'Aplikasi Digital';

  const demoUrl = (app.demoUrl || '').trim().slice(0, 500);
  if (demoUrl && !isSafeHttpUrl(demoUrl)) {
    throw new Error('URL demo harus diawali dengan https:// atau http:// yang valid.');
  }

  const screenshotUrl = (app.screenshotUrl || '').trim().slice(0, 500);
  if (screenshotUrl && !isSafeImageUrl(screenshotUrl)) {
    throw new Error('URL screenshot tidak valid. Gunakan preview otomatis, unggahan file, atau URL https:// yang aman.');
  }

  const status: DemoAppStatus = VALID_DEMO_APP_STATUSES.has(app.status)
    ? app.status
    : 'demo_tersedia';

  if (status === 'demo_tersedia' && !demoUrl) {
    throw new Error(
      'Aplikasi yang dipublikasikan wajib memiliki URL demo yang valid.',
    );
  }

  const features = (app.features || [])
    .map((item) => item.trim().slice(0, 160))
    .filter(Boolean)
    .slice(0, 15);

  const domain = (app.domain || extractDomainFromUrl(demoUrl)).trim().slice(0, 255);
  const pageTitle = (app.pageTitle || '').trim().slice(0, 200);
  const metaDescription = (app.metaDescription || '').trim().slice(0, 600);
  const ogTitle = (app.ogTitle || '').trim().slice(0, 200);
  const ogDescription = (app.ogDescription || '').trim().slice(0, 600);
  const rawOgImg = (app.ogImageUrl || '').trim().slice(0, 500);
  const ogImageUrl = rawOgImg && /^https:\/\/.+/.test(rawOgImg) ? rawOgImg : '';
  const rawFavicon = (app.faviconUrl || '').trim().slice(0, 500);
  const faviconUrl = rawFavicon && /^https:\/\/.+/.test(rawFavicon) ? rawFavicon : '';
  const screenshotSource = (app.screenshotSource || '').trim().slice(0, 40);
  const previewUpdatedAt = (app.previewUpdatedAt || '').trim().slice(0, 60);
  const rawVideoUrl = (app.videoPreviewUrl || '').trim().slice(0, 500);
  const videoPreviewUrl = rawVideoUrl && isSafeHttpUrl(rawVideoUrl) ? rawVideoUrl : '';

  return {
    id: cleanId,
    orderNumber: Math.max(1, Math.min(1000, Math.round(Number(app.orderNumber) || 1))),
    name,
    subtitle: (app.subtitle || '').trim().slice(0, 180),
    category,
    description: (app.description || '').trim().slice(0, 1200),
    features,
    icon: (app.icon || 'LayoutDashboard').trim().slice(0, 40),
    status,
    demoUrl,
    screenshotUrl,
    isVisible: Boolean(app.isVisible),
    ...(domain ? { domain } : {}),
    ...(pageTitle ? { pageTitle } : {}),
    ...(metaDescription ? { metaDescription } : {}),
    ...(ogTitle ? { ogTitle } : {}),
    ...(ogDescription ? { ogDescription } : {}),
    ...(ogImageUrl ? { ogImageUrl } : {}),
    ...(faviconUrl ? { faviconUrl } : {}),
    ...(screenshotSource ? { screenshotSource } : {}),
    ...(previewUpdatedAt ? { previewUpdatedAt } : {}),
    ...(videoPreviewUrl ? { videoPreviewUrl } : {}),
  };
}

export async function saveDemoApp(app: DemoAppItem, isNew: boolean): Promise<void> {
  const serialized = buildDemoAppFirestorePayload(app);
  const ref = doc(db, 'demo_apps', serialized.id);
  let actualOp: OperationType = isNew ? OperationType.CREATE : OperationType.UPDATE;

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      actualOp = OperationType.CREATE;
      await setDoc(ref, {
        ...serialized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      actualOp = OperationType.UPDATE;
      const existingData = existingSnap.data() as Record<string, unknown>;
      await setDoc(ref, {
        ...serialized,
        createdAt: existingData.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, actualOp, `demo_apps/${serialized.id}`);
  }

  try {
    await logAdminAudit(
      isNew ? 'TAMBAH_GALERI_APLIKASI' : 'UPDATE_GALERI_APLIKASI',
      'demo_app',
      serialized.id,
      `${isNew ? 'Menambahkan' : 'Memperbarui'} aplikasi "${serialized.name}" (${serialized.demoUrl || 'tanpa URL'}, Tampil: ${serialized.isVisible ? 'Dipublikasikan' : 'Disembunyikan'}).`,
    );
  } catch (auditErr) {
    console.warn('Non-fatal audit log error after demo app save:', auditErr);
  }
}

export async function deleteDemoApp(app: DemoAppItem): Promise<void> {
  const path = `demo_apps/${app.id}`;
  try {
    await deleteDoc(doc(db, 'demo_apps', app.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
  try {
    await logAdminAudit(
      'HAPUS_GALERI_APLIKASI',
      'demo_app',
      app.id,
      `Menghapus aplikasi "${app.name}" dari Galeri Aplikasi SAKITA.`,
    );
  } catch (auditErr) {
    console.warn('Non-fatal audit log error after demo app delete:', auditErr);
  }
}

export async function seedDefaultDemoApps(): Promise<number> {
  let syncedCount = 0;
  const existingUrls = new Set<string>();
  try {
    const existingSnap = await getDocs(collection(db, 'demo_apps'));
    for (const d of existingSnap.docs) {
      const data = d.data() as Partial<DemoAppItem>;
      const urlKey = normalizeDemoUrlKey(data.demoUrl || '');
      if (urlKey) existingUrls.add(urlKey);
    }
  } catch (err) {
    console.warn('Non-fatal preload check in seedDefaultDemoApps:', err);
  }

  for (const app of DEFAULT_DEMO_APPS) {
    const ref = doc(db, 'demo_apps', app.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const appUrlKey = normalizeDemoUrlKey(app.demoUrl);
      if (appUrlKey && existingUrls.has(appUrlKey)) {
        // Already exists under another document ID — prevent duplicate entries
        continue;
      }
      const serialized = buildDemoAppFirestorePayload(app);
      try {
        await setDoc(ref, {
          ...serialized,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        if (appUrlKey) existingUrls.add(appUrlKey);
        syncedCount += 1;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `demo_apps/${serialized.id}`);
      }
    } else {
      // Upgrade older official docs (e.g., sakita-academic / sakita-cbt previously without demoUrl or screenshot)
      const existing = snap.data() as Partial<DemoAppItem>;
      const missingUrl = !existing.demoUrl || !isSafeHttpUrl(existing.demoUrl);
      const missingShot = !existing.screenshotUrl || !isSafeImageUrl(existing.screenshotUrl);
      if (missingUrl || missingShot) {
        const merged: DemoAppItem = {
          ...app,
          ...existing,
          id: app.id,
          demoUrl: missingUrl ? app.demoUrl : String(existing.demoUrl),
          screenshotUrl: missingShot ? app.screenshotUrl : String(existing.screenshotUrl),
          status: 'demo_tersedia',
          isVisible: typeof existing.isVisible === 'boolean' ? existing.isVisible : true,
          domain: existing.domain || app.domain,
          pageTitle: existing.pageTitle || app.pageTitle,
          metaDescription: existing.metaDescription || app.metaDescription,
          screenshotSource: missingShot ? app.screenshotSource : existing.screenshotSource,
        };
        const serialized = buildDemoAppFirestorePayload(merged);
        try {
          await setDoc(ref, {
            ...serialized,
            createdAt: existing.createdAt ?? serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          syncedCount += 1;
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `demo_apps/${serialized.id}`);
        }
      }
    }
  }
  if (syncedCount > 0) {
    try {
      await logAdminAudit(
        'INISIALISASI_GALERI_APLIKASI',
        'demo_app',
        'default-catalog',
        `Menyinkronkan ${syncedCount} aplikasi demo resmi SAKITA ke Firestore.`,
      );
    } catch (auditErr) {
      console.warn('Non-fatal audit log error after seeding demo apps:', auditErr);
    }
  }
  return syncedCount;
}

export async function requestSmartDemoPreview(rawUrl: string): Promise<SmartPreviewResult> {
  const cleanUrl = (rawUrl || '').trim();
  if (!cleanUrl) {
    throw new Error('Masukkan link aplikasi demo terlebih dahulu.');
  }
  const headers = await getAdminAuthHeaders();
  const resp = await fetch(apiUrl('/api/admin/demo-apps/preview'), {
    method: 'POST',
    headers: {
      ...headers,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ url: cleanUrl }),
  });

  if (!isJsonResponse(resp)) {
    throw new Error(
      'Layanan Smart Auto Preview tidak merespons JSON pada server ini. Pastikan API backend aktif.',
    );
  }

  const data = (await resp.json()) as Partial<SmartPreviewResult> & { error?: string };
  if (!resp.ok || !data.ok) {
    throw new Error(data.error || 'Gagal mengambil preview otomatis dari URL tersebut.');
  }
  return data as SmartPreviewResult;
}

export async function uploadDataUrlAsPublicAsset(
  rawDataUrl: string,
  fileName = 'sakita-preview.jpg',
): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sesi admin tidak aktif. Silakan login kembali.');
  }
  const validPrefixPattern = /^data:(image\/(?:jpeg|png|webp));base64,/;
  if (!validPrefixPattern.test(rawDataUrl)) {
    throw new Error('Format data screenshot tidak valid.');
  }

  let dataUrl = rawDataUrl;
  let finalMime: 'image/jpeg' | 'image/png' | 'image/webp' = 'image/jpeg';

  // Compress crisply to 16:9 desktop resolution under 650 KB for fast visitor loading & Firestore limits
  const attempts: Array<{ maxDim: number; quality: number }> = [
    { maxDim: 1280, quality: 0.84 },
    { maxDim: 1120, quality: 0.78 },
    { maxDim: 960, quality: 0.72 },
    { maxDim: 800, quality: 0.64 },
    { maxDim: 680, quality: 0.56 },
  ];
  for (const step of attempts) {
    dataUrl = await compressImageDataUrl(rawDataUrl, step.maxDim, step.quality);
    finalMime = 'image/jpeg';
    if (dataUrl.length <= 650_000) {
      break;
    }
  }

  if (!validPrefixPattern.test(dataUrl) || dataUrl.length > 860_000) {
    throw new Error('Ukuran screenshot masih terlalu besar setelah kompresi.');
  }

  const assetId = makeClientId('ast');
  const cleanName = (fileName || 'sakita-preview.jpg').trim().slice(0, 200);
  try {
    await setDoc(doc(db, 'public_assets', assetId), {
      id: assetId,
      fileName: cleanName,
      mimeType: finalMime,
      dataUrl,
      uploadedByUid: user.uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `public_assets/${assetId}`);
  }

  const assetRef = `firestore-asset:${assetId}`;
  const previewBlobUrl = dataUrlToBlobUrl(dataUrl, finalMime);
  if (previewBlobUrl) {
    publicAssetObjectUrlCache.set(assetRef, previewBlobUrl);
  }
  return assetRef;
}

export async function uploadAdminAsset(file: File): Promise<string> {
  const lowerType = (file.type || '').toLowerCase();
  const lowerName = (file.name || '').toLowerCase();
  const isJpg = lowerType === 'image/jpeg' || lowerType === 'image/jpg' || /\.(jpe?g)$/.test(lowerName);
  const isPng = lowerType === 'image/png' || lowerName.endsWith('.png');
  const isWebp = lowerType === 'image/webp' || lowerName.endsWith('.webp');

  if (!isJpg && !isPng && !isWebp) {
    throw new Error('Format gambar tidak didukung. Gunakan JPG, PNG, atau WEBP.');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Ukuran gambar melebihi batas maksimal 15 MB.');
  }

  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sesi admin tidak aktif. Silakan login kembali.');
  }

  const validPrefixPattern = /^data:(image\/(?:jpeg|png|webp));base64,/;
  let dataUrl = '';
  let finalMime: 'image/jpeg' | 'image/png' | 'image/webp' = isPng
    ? 'image/png'
    : isWebp
      ? 'image/webp'
      : 'image/jpeg';

  // Keep small files (< 450KB) lossless when already in a valid image format
  if (file.size <= 450 * 1024) {
    const raw = await readFileAsDataUrl(file);
    if (raw.length <= 650_000 && validPrefixPattern.test(raw)) {
      dataUrl = raw;
    }
  }

  // Otherwise decode once via object URL (low mobile RAM) and compress crisply under 650KB
  if (!dataUrl) {
    const tempObjectUrl = URL.createObjectURL(file);
    try {
      const attempts: Array<{ maxDim: number; quality: number }> = [
        { maxDim: 1200, quality: 0.86 },
        { maxDim: 960, quality: 0.78 },
        { maxDim: 800, quality: 0.7 },
        { maxDim: 680, quality: 0.6 },
        { maxDim: 560, quality: 0.55 },
      ];
      for (const step of attempts) {
        dataUrl = await compressImageDataUrl(tempObjectUrl, step.maxDim, step.quality);
        finalMime = 'image/jpeg';
        if (dataUrl.length <= 650_000) {
          break;
        }
      }
    } finally {
      URL.revokeObjectURL(tempObjectUrl);
    }
  }

  const headerMimeMatch = dataUrl.match(validPrefixPattern);
  if (!headerMimeMatch) {
    throw new Error('Format file gambar tidak valid setelah pemrosesan.');
  }
  finalMime = headerMimeMatch[1] as 'image/jpeg' | 'image/png' | 'image/webp';

  if (dataUrl.length > 860_000) {
    throw new Error('Ukuran gambar masih terlalu besar setelah optimasi. Gunakan gambar beresolusi lebih ringkas.');
  }

  const assetId = makeClientId('ast');
  const cleanName = (file.name || 'sakita-asset.jpg').trim().slice(0, 200) || 'sakita-asset.jpg';
  try {
    await setDoc(doc(db, 'public_assets', assetId), {
      id: assetId,
      fileName: cleanName,
      mimeType: finalMime,
      dataUrl,
      uploadedByUid: user.uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `public_assets/${assetId}`);
  }

  const assetRef = `firestore-asset:${assetId}`;
  const previewBlobUrl = dataUrlToBlobUrl(dataUrl, finalMime);
  if (previewBlobUrl) {
    publicAssetObjectUrlCache.set(assetRef, previewBlobUrl);
  }
  return assetRef;
}

export async function sendTestAdminNotification(): Promise<{
  email: { recipient: string; status: 'sent' | 'failed' | 'unconfigured'; errorMessage: string };
  whatsapp: { recipient: string; status: 'sent' | 'failed' | 'unconfigured'; errorMessage: string };
}> {
  const headers = await getAdminAuthHeaders();
  const resp = await fetch(apiUrl('/api/notifications/test-admin'), {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
  });
  if (!isJsonResponse(resp)) {
    throw new Error(
      'Server notifikasi otomatis tidak terdeteksi pada domain ini. Pastikan aplikasi dijalankan sebagai server Node.js atau atur VITE_API_BASE_URL.',
    );
  }
  const data = (await resp.json()) as {
    email?: { recipient: string; status: 'sent' | 'failed' | 'unconfigured'; errorMessage: string };
    whatsapp?: { recipient: string; status: 'sent' | 'failed' | 'unconfigured'; errorMessage: string };
    error?: string;
  };
  if (!resp.ok || !data.email || !data.whatsapp) {
    throw new Error(data.error || 'Gagal menjalankan tes notifikasi admin.');
  }
  return { email: data.email, whatsapp: data.whatsapp };
}

export async function fetchAuditLogs(): Promise<import('../types').AuditLog[]> {
  const path = 'audit_logs';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as import('../types').AuditLog);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// =========================================================================
// V5.0 INSTITUTIONAL ECOSYSTEM (Profile, Learning Tracks, AI Tools, Free Class)
// =========================================================================

export function normalizeInstitutionProfile(
  raw?: Partial<InstitutionProfile> | null,
): InstitutionProfile {
  if (!raw) return { ...DEFAULT_INSTITUTION_PROFILE };
  return {
    ...DEFAULT_INSTITUTION_PROFILE,
    ...raw,
    id: 'default',
    homePrinciples:
      Array.isArray(raw.homePrinciples) && raw.homePrinciples.length > 0
        ? raw.homePrinciples
        : DEFAULT_INSTITUTION_PROFILE.homePrinciples,
    whatIsSakitaParagraphs:
      Array.isArray(raw.whatIsSakitaParagraphs) && raw.whatIsSakitaParagraphs.length > 0
        ? raw.whatIsSakitaParagraphs
        : DEFAULT_INSTITUTION_PROFILE.whatIsSakitaParagraphs,
    whyFoundedParagraphs:
      Array.isArray(raw.whyFoundedParagraphs) && raw.whyFoundedParagraphs.length > 0
        ? raw.whyFoundedParagraphs
        : DEFAULT_INSTITUTION_PROFILE.whyFoundedParagraphs,
    philosophyParagraphs:
      Array.isArray(raw.philosophyParagraphs) && raw.philosophyParagraphs.length > 0
        ? raw.philosophyParagraphs
        : DEFAULT_INSTITUTION_PROFILE.philosophyParagraphs,
    philosophyPrinciples:
      Array.isArray(raw.philosophyPrinciples) && raw.philosophyPrinciples.length > 0
        ? raw.philosophyPrinciples
        : DEFAULT_INSTITUTION_PROFILE.philosophyPrinciples,
    missions:
      Array.isArray(raw.missions) && raw.missions.length > 0
        ? raw.missions
        : DEFAULT_INSTITUTION_PROFILE.missions,
    advantages:
      Array.isArray(raw.advantages) && raw.advantages.length > 0
        ? raw.advantages
        : DEFAULT_INSTITUTION_PROFILE.advantages,
    founderPhotoUrl:
      (raw.founderPhotoUrl || '').trim() || DEFAULT_INSTITUTION_PROFILE.founderPhotoUrl,
    founderBioParagraphs:
      Array.isArray(raw.founderBioParagraphs) && raw.founderBioParagraphs.length > 0
        ? raw.founderBioParagraphs
        : DEFAULT_INSTITUTION_PROFILE.founderBioParagraphs,
    founderMessageParagraphs:
      Array.isArray(raw.founderMessageParagraphs) && raw.founderMessageParagraphs.length > 0
        ? raw.founderMessageParagraphs
        : DEFAULT_INSTITUTION_PROFILE.founderMessageParagraphs,
    closingParagraphs:
      Array.isArray(raw.closingParagraphs) && raw.closingParagraphs.length > 0
        ? raw.closingParagraphs
        : DEFAULT_INSTITUTION_PROFILE.closingParagraphs,
  };
}

export async function fetchInstitutionProfile(): Promise<InstitutionProfile> {
  try {
    const snap = await getDoc(doc(db, 'institution_profile', 'default'));
    if (!snap.exists()) return { ...DEFAULT_INSTITUTION_PROFILE };
    return normalizeInstitutionProfile(snap.data() as Partial<InstitutionProfile>);
  } catch {
    return { ...DEFAULT_INSTITUTION_PROFILE };
  }
}

export async function saveInstitutionProfile(profile: InstitutionProfile): Promise<void> {
  const cleanList = (arr: string[] | undefined, maxItems: number, maxLen: number) =>
    (arr || [])
      .map((item) => item.trim().slice(0, maxLen))
      .filter(Boolean)
      .slice(0, maxItems);

  const payload = {
    id: 'default',
    brandName: (profile.brandName || DEFAULT_INSTITUTION_PROFILE.brandName).trim().slice(0, 120),
    shortName: (profile.shortName || DEFAULT_INSTITUTION_PROFILE.shortName).trim().slice(0, 40),
    tagline: (profile.tagline || DEFAULT_INSTITUTION_PROFILE.tagline).trim().slice(0, 180),
    homeLabel: (profile.homeLabel || '').trim().slice(0, 80),
    homeHeadline: (profile.homeHeadline || '').trim().slice(0, 240),
    homeDescription: (profile.homeDescription || '').trim().slice(0, 1000),
    homePrinciples: cleanList(profile.homePrinciples, 6, 80),
    aboutTitle: (profile.aboutTitle || '').trim().slice(0, 140),
    aboutHeadline: (profile.aboutHeadline || '').trim().slice(0, 240),
    whatIsSakitaTitle: (profile.whatIsSakitaTitle || '').trim().slice(0, 160),
    whatIsSakitaParagraphs: cleanList(profile.whatIsSakitaParagraphs, 15, 900),
    whyFoundedTitle: (profile.whyFoundedTitle || '').trim().slice(0, 160),
    whyFoundedParagraphs: cleanList(profile.whyFoundedParagraphs, 20, 900),
    philosophyHeadline: (profile.philosophyHeadline || '').trim().slice(0, 240),
    philosophyParagraphs: cleanList(profile.philosophyParagraphs, 15, 900),
    philosophyPrinciples: cleanList(profile.philosophyPrinciples, 12, 200),
    philosophyNote: (profile.philosophyNote || '').trim().slice(0, 600),
    vision: (profile.vision || DEFAULT_INSTITUTION_PROFILE.vision).trim().slice(0, 1000),
    missions: cleanList(profile.missions, 15, 400),
    advantagesTitle: (profile.advantagesTitle || '').trim().slice(0, 160),
    advantages: (profile.advantages || [])
      .filter((a) => a.title.trim().length > 0)
      .slice(0, 15)
      .map((a) => ({
        title: a.title.trim().slice(0, 120),
        description: a.description.trim().slice(0, 400),
      })),
    founderLabel: (profile.founderLabel || '').trim().slice(0, 80),
    founderTitle: (profile.founderTitle || '').trim().slice(0, 160),
    founderName: (profile.founderName || DEFAULT_INSTITUTION_PROFILE.founderName).trim().slice(0, 140),
    founderRole: (profile.founderRole || '').trim().slice(0, 140),
    founderProfession: (profile.founderProfession || '').trim().slice(0, 180),
    founderPhotoUrl: (profile.founderPhotoUrl || '').trim().slice(0, 500),
    founderBioParagraphs: cleanList(profile.founderBioParagraphs, 15, 900),
    founderMessageTitle: (profile.founderMessageTitle || '').trim().slice(0, 160),
    founderMessageParagraphs: cleanList(profile.founderMessageParagraphs, 20, 900),
    founderMessageQuote: (profile.founderMessageQuote || '').trim().slice(0, 600),
    closingTitle: (profile.closingTitle || '').trim().slice(0, 160),
    closingParagraphs: cleanList(profile.closingParagraphs, 12, 600),
    closingHeadline: (profile.closingHeadline || '').trim().slice(0, 240),
    contactTitle: (profile.contactTitle || '').trim().slice(0, 160),
    contactWhatsapp: (profile.contactWhatsapp || '').trim().slice(0, 40),
    contactWebsite: (profile.contactWebsite || '').trim().slice(0, 200),
    institutionalCoverUrl: (profile.institutionalCoverUrl || '').trim().slice(0, 500),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'institution_profile', 'default'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'institution_profile/default');
  }

  try {
    await logAdminAudit(
      'UPDATE_PROFIL_SAKITA',
      'institution_profile',
      'default',
      'Memperbarui konten Profil Lembaga SEKOLAH AI KITA (identitas, filosofi, visi-misi, founder, kontak).',
    );
  } catch {
    // Non-fatal audit
  }
}

export async function fetchPublicLearningTracks(): Promise<LearningTrack[]> {
  try {
    const q = query(collection(db, 'learning_tracks'), where('isActive', '==', true));
    const snap = await getDocs(q);
    if (snap.empty) return [...DEFAULT_LEARNING_TRACKS];
    return snap.docs
      .map((d) => ({ ...(d.data() as LearningTrack), id: d.id }))
      .sort((a, b) => (a.orderNumber || 0) - (b.orderNumber || 0));
  } catch {
    return [...DEFAULT_LEARNING_TRACKS];
  }
}

export async function saveLearningTrack(track: LearningTrack, isNew: boolean): Promise<void> {
  const cleanId = (track.id || track.name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);
  if (cleanId.length < 2) {
    throw new Error('ID bidang pembelajaran minimal 2 karakter.');
  }

  const ref = doc(db, 'learning_tracks', cleanId);
  const payload = {
    id: cleanId,
    number: (track.number || String(track.orderNumber || 1).padStart(2, '0')).trim().slice(0, 10),
    name: track.name.trim().slice(0, 120),
    fieldTitle: track.fieldTitle.trim().slice(0, 140),
    description: track.description.trim().slice(0, 800),
    icon: (track.icon || 'Code2').trim().slice(0, 40),
    orderNumber: Math.max(1, Math.min(1000, Math.round(Number(track.orderNumber) || 1))),
    isActive: Boolean(track.isActive),
    linkedProgramIds: (track.linkedProgramIds || [])
      .map((id) => id.trim())
      .filter(Boolean)
      .slice(0, 20),
  };

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = existingSnap.data() as Record<string, unknown>;
      await setDoc(ref, {
        ...payload,
        createdAt: existingData.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      `learning_tracks/${cleanId}`,
    );
  }

  try {
    await logAdminAudit(
      isNew ? 'TAMBAH_BIDANG_AI' : 'UPDATE_BIDANG_AI',
      'learning_track',
      cleanId,
      `${isNew ? 'Menambahkan' : 'Memperbarui'} bidang pembelajaran "${payload.name}".`,
    );
  } catch {
    // Non-fatal
  }
}

export async function deleteLearningTrack(track: LearningTrack): Promise<void> {
  try {
    await deleteDoc(doc(db, 'learning_tracks', track.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `learning_tracks/${track.id}`);
  }
  try {
    await logAdminAudit(
      'HAPUS_BIDANG_AI',
      'learning_track',
      track.id,
      `Menghapus bidang pembelajaran "${track.name}".`,
    );
  } catch {
    // Non-fatal
  }
}

export async function seedDefaultLearningTracks(): Promise<number> {
  let count = 0;
  for (const track of DEFAULT_LEARNING_TRACKS) {
    const ref = doc(db, 'learning_tracks', track.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await saveLearningTrack(track, true);
      count += 1;
    }
  }
  return count;
}

export async function fetchPublicAiTools(): Promise<AiToolItem[]> {
  try {
    const q = query(collection(db, 'ai_tools'), where('isActive', '==', true));
    const snap = await getDocs(q);
    if (snap.empty) return [...DEFAULT_AI_TOOLS];
    return snap.docs
      .map((d) => ({ ...(d.data() as AiToolItem), id: d.id }))
      .sort((a, b) => (a.orderNumber || 0) - (b.orderNumber || 0));
  } catch {
    return [...DEFAULT_AI_TOOLS];
  }
}

export async function saveAiTool(tool: AiToolItem, isNew: boolean): Promise<void> {
  const cleanId = (tool.id || tool.name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);
  if (cleanId.length < 2) {
    throw new Error('ID tool AI minimal 2 karakter.');
  }

  const validCats: AiToolCategory[] = [
    'assistant_productivity',
    'application_development',
    'creative_multimedia',
  ];
  const category: AiToolCategory = validCats.includes(tool.category)
    ? tool.category
    : 'assistant_productivity';
  const officialUrl = (tool.officialUrl || '').trim().slice(0, 500);
  if (officialUrl && !isSafeHttpUrl(officialUrl)) {
    throw new Error('URL resmi tool AI harus diawali https:// atau http://.');
  }

  const ref = doc(db, 'ai_tools', cleanId);
  const payload = {
    id: cleanId,
    name: tool.name.trim().slice(0, 120),
    category,
    description: (tool.description || '').trim().slice(0, 500),
    logoUrl: (tool.logoUrl || '').trim().slice(0, 500),
    officialUrl,
    orderNumber: Math.max(1, Math.min(1000, Math.round(Number(tool.orderNumber) || 1))),
    isActive: Boolean(tool.isActive),
  };

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = existingSnap.data() as Record<string, unknown>;
      await setDoc(ref, {
        ...payload,
        createdAt: existingData.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      `ai_tools/${cleanId}`,
    );
  }

  try {
    await logAdminAudit(
      isNew ? 'TAMBAH_TOOL_AI' : 'UPDATE_TOOL_AI',
      'ai_tool',
      cleanId,
      `${isNew ? 'Menambahkan' : 'Memperbarui'} tool AI "${payload.name}".`,
    );
  } catch {
    // Non-fatal
  }
}

export async function deleteAiTool(tool: AiToolItem): Promise<void> {
  try {
    await deleteDoc(doc(db, 'ai_tools', tool.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `ai_tools/${tool.id}`);
  }
  try {
    await logAdminAudit(
      'HAPUS_TOOL_AI',
      'ai_tool',
      tool.id,
      `Menghapus tool AI "${tool.name}".`,
    );
  } catch {
    // Non-fatal
  }
}

export async function seedDefaultAiTools(): Promise<number> {
  let count = 0;
  for (const tool of DEFAULT_AI_TOOLS) {
    const ref = doc(db, 'ai_tools', tool.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await saveAiTool(tool, true);
      count += 1;
    }
  }
  return count;
}

export interface CreateFreeClassRegistrationInput {
  programId: string;
  programName: string;
  fullName: string;
  whatsapp: string;
  email: string;
  profession: string;
  city: string;
  institution?: string;
}

export async function createFreeClassRegistration(
  input: CreateFreeClassRegistrationInput,
): Promise<FreeClassRegistration> {
  const normalizedWhatsapp = normalizeWhatsappID(input.whatsapp);
  if (!/^62[0-9]{8,15}$/.test(normalizedWhatsapp)) {
    throw new Error('Format nomor WhatsApp tidak valid. Contoh: 081234567890.');
  }
  const cleanEmail = input.email.trim().toLowerCase().slice(0, 160);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Format alamat email tidak valid.');
  }

  const regId = makeClientId('freg');
  const payload = {
    id: regId,
    programId: input.programId.trim().slice(0, 100),
    programName: input.programName.trim().slice(0, 180),
    fullName: input.fullName.trim().slice(0, 140),
    whatsapp: normalizedWhatsapp,
    email: cleanEmail,
    profession: input.profession.trim().slice(0, 120),
    city: input.city.trim().slice(0, 100),
    institution: (input.institution || '').trim().slice(0, 180),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'free_registrations', regId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `free_registrations/${regId}`);
  }

  return {
    ...payload,
    createdAt: new Date().toISOString(),
  };
}

export async function deleteFreeClassRegistration(reg: FreeClassRegistration): Promise<void> {
  try {
    await deleteDoc(doc(db, 'free_registrations', reg.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `free_registrations/${reg.id}`);
  }
}

