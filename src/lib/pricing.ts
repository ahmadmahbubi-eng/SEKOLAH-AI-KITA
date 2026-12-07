import type {
  Payment,
  Program,
  ProgramPromoConfig,
  Registration,
  RegistrationTicket,
  TrainingPackageOption,
} from '../types';

export const FLAGSHIP_PROGRAM_ID = 'sakita-2026-batch-1';
export const PALEMBANG_PROGRAM_ID = 'sakita-palembang-2027-batch-1';
export const PALEMBANG_PROGRAM_SLUG = 'bootcamp-palembang-februari-2027';
export const PALEMBANG_LEGACY_PROGRAM_SLUG = 'bootcamp-palembang-januari-2027';
export const PALEMBANG_LEGACY_JAN_BANNER_URL =
  '/assets/aistudio/Poster_Bootcamp_AI_Sekolah_AI_Kita_Palembang_db8b08e0.png';

export const DEFAULT_JAMBI_PROMO_CONFIG: ProgramPromoConfig = {
  enabled: true,
  status: 'auto',
  name: 'EARLY BIRD SPECIAL',
  title: 'Investasi Keterampilan Masa Depan',
  description:
    'Nikmati harga promo Rp1.950.000 (hemat Rp550.000) hanya hingga 17 Desember 2026.',
  normalPriceNotice: 'Harga normal Rp2.500.000 berlaku mulai 18 Desember 2026.',
  termsNotice:
    'Harga promo berlaku bagi peserta yang menyelesaikan pembayaran paling lambat 17 Desember 2026 pukul 23.59 WIB. Pendaftaran tanpa pembayaran tidak mengunci harga promo. Biaya pelatihan tidak termasuk penginapan.',
  ctaLabel: 'Daftar & Amankan Harga Promo',
  startDate: '',
  endDate: '2026-12-17',
  endTime: '23:59:59',
  timezone: 'Asia/Jakarta',
  showCountdown: true,
  showStrikethrough: true,
  showSavings: true,
};

export const DEFAULT_PALEMBANG_PROMO_CONFIG: ProgramPromoConfig = {
  enabled: true,
  status: 'auto',
  name: 'EARLY BIRD SPECIAL',
  title: 'Investasi Keterampilan Masa Depan',
  description:
    'Nikmati harga promo Rp1.950.000 (hemat Rp550.000) hanya hingga 15 Januari 2027.',
  normalPriceNotice: 'Harga normal Rp2.500.000 berlaku mulai 16 Januari 2027.',
  termsNotice:
    'Harga promo berlaku bagi peserta yang menyelesaikan pembayaran paling lambat 15 Januari 2027 pukul 23.59 WIB. Pendaftaran tanpa pembayaran tidak mengunci harga promo. Biaya pelatihan tidak termasuk penginapan.',
  ctaLabel: 'Daftar & Amankan Harga Promo',
  startDate: '',
  endDate: '2027-01-15',
  endTime: '23:59:59',
  timezone: 'Asia/Jakarta',
  showCountdown: true,
  showStrikethrough: true,
  showSavings: true,
};

export const DEFAULT_INACTIVE_PROMO_CONFIG: ProgramPromoConfig = {
  enabled: false,
  status: 'auto',
  name: 'EARLY BIRD SPECIAL',
  title: 'Daftar Lebih Awal, Hemat Lebih Banyak!',
  description: '',
  normalPriceNotice: '',
  termsNotice:
    'Harga promo berlaku bagi peserta yang menyelesaikan pembayaran sebelum batas waktu promo berakhir. Pendaftaran tanpa pembayaran tidak mengunci harga promo.',
  ctaLabel: 'Amankan Harga Promo Sekarang',
  startDate: '',
  endDate: '',
  endTime: '23:59:59',
  timezone: 'Asia/Jakarta',
  showCountdown: true,
  showStrikethrough: true,
  showSavings: true,
};

const TIMEZONE_OFFSETS: Record<string, string> = {
  'Asia/Jakarta': '+07:00',
  'Asia/Makassar': '+08:00',
  'Asia/Jayapura': '+09:00',
  UTC: '+00:00',
};

const TIMEZONE_SHORT_LABELS: Record<string, string> = {
  'Asia/Jakarta': 'WIB',
  'Asia/Makassar': 'WITA',
  'Asia/Jayapura': 'WIT',
  UTC: 'UTC',
};

export function getTimezoneOffset(timezone?: string): string {
  if (!timezone) return '+07:00';
  return TIMEZONE_OFFSETS[timezone] || '+07:00';
}

export function getTimezoneShortLabel(timezone?: string): string {
  if (!timezone) return 'WIB';
  return TIMEZONE_SHORT_LABELS[timezone] || 'WIB';
}

function normalizeTimeString(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (/^\d{2}:\d{2}:\d{2}$/.test(trimmed)) return trimmed;
  if (/^\d{2}:\d{2}$/.test(trimmed)) return `${trimmed}:59`;
  return '23:59:59';
}

/**
 * Computes the exact start timestamp (ms) of the promo window, if startDate is set.
 */
export function getPromoStartMs(promo?: ProgramPromoConfig | null): number | null {
  if (!promo?.startDate || !/^\d{4}-\d{2}-\d{2}$/.test(promo.startDate.trim())) {
    return null;
  }
  const offset = getTimezoneOffset(promo.timezone);
  const ms = new Date(`${promo.startDate.trim()}T00:00:00${offset}`).getTime();
  return Number.isNaN(ms) ? null : ms;
}

/**
 * Computes the exact transition instant (ms) when the promo ENDS and normal pricing begins.
 * Example: endDate="2026-12-06", endTime="23:59:59", timezone="Asia/Jakarta"
 *   -> Last valid Early Bird second: 2026-12-06T23:59:59.999+07:00
 *   -> Normal price begins at:       2026-12-07T00:00:00.000+07:00 (cutoffMs)
 *   -> At nowMs = 2026-12-06T23:59:59+07:00: nowMs < cutoffMs  (EARLY BIRD ACTIVE)
 *   -> At nowMs = 2026-12-07T00:00:00+07:00: nowMs >= cutoffMs (NORMAL PRICE ACTIVE)
 */
export function getPromoCutoffMs(promo?: ProgramPromoConfig | null): number | null {
  if (!promo?.endDate || !/^\d{4}-\d{2}-\d{2}$/.test(promo.endDate.trim())) {
    return null;
  }
  const offset = getTimezoneOffset(promo.timezone);
  const timeStr = normalizeTimeString(promo.endTime);
  const inclusiveEndMs = new Date(`${promo.endDate.trim()}T${timeStr}${offset}`).getTime();
  if (Number.isNaN(inclusiveEndMs)) return null;
  // Transition occurs immediately after the inclusive end second (e.g. +1000ms -> 00:00:00 next day)
  return inclusiveEndMs + 1000;
}

export function getPromoCutoffIso(promo?: ProgramPromoConfig | null): string | null {
  const cutoffMs = getPromoCutoffMs(promo);
  if (cutoffMs === null) return null;
  return new Date(cutoffMs).toISOString();
}

export function isLegacyV3JambiPromoConfig(promo?: ProgramPromoConfig | null): boolean {
  if (!promo) return false;
  const isOldCutoff = (promo.endDate || '').trim() === '2026-12-06';
  const mentionsOldPrice =
    (promo.normalPriceNotice || '').includes('3.500.000') ||
    (promo.description || '').includes('6 Desember 2026');
  return isOldCutoff && mentionsOldPrice;
}

export function isLegacyV6PalembangPromoConfig(promo?: ProgramPromoConfig | null): boolean {
  if (!promo) return false;
  const endDate = (promo.endDate || '').trim();
  const desc = promo.description || '';
  const notice = promo.normalPriceNotice || '';
  return (
    endDate === '2026-12-25' ||
    desc.includes('25 Desember 2026') ||
    notice.includes('26 Desember 2026')
  );
}

export function getProgramPromoConfig(program?: Program | null): ProgramPromoConfig {
  const isPalembang = Boolean(
    program &&
      (program.id === PALEMBANG_PROGRAM_ID ||
        program.slug === PALEMBANG_PROGRAM_SLUG ||
        program.slug === PALEMBANG_LEGACY_PROGRAM_SLUG),
  );
  if (program?.promoConfig) {
    if (program.id === FLAGSHIP_PROGRAM_ID && isLegacyV3JambiPromoConfig(program.promoConfig)) {
      return { ...DEFAULT_JAMBI_PROMO_CONFIG };
    }
    if (isPalembang && isLegacyV6PalembangPromoConfig(program.promoConfig)) {
      return { ...DEFAULT_PALEMBANG_PROMO_CONFIG };
    }
    return {
      ...DEFAULT_INACTIVE_PROMO_CONFIG,
      ...program.promoConfig,
    };
  }
  if (isPalembang) {
    return { ...DEFAULT_PALEMBANG_PROMO_CONFIG };
  }
  if (!program || program.id === FLAGSHIP_PROGRAM_ID) {
    return { ...DEFAULT_JAMBI_PROMO_CONFIG };
  }
  return { ...DEFAULT_INACTIVE_PROMO_CONFIG };
}

export interface EvaluatedPromoState {
  config: ProgramPromoConfig;
  isActive: boolean;
  isExpired: boolean;
  isBeforeStart: boolean;
  cutoffMs: number | null;
  cutoffIso: string | null;
  startMs: number | null;
  timezoneShort: string;
  remainingMs: number;
}

export function evaluateProgramPromo(
  program: Program | null | undefined,
  nowMs: number,
): EvaluatedPromoState {
  const config = getProgramPromoConfig(program);
  const startMs = getPromoStartMs(config);
  const cutoffMs = getPromoCutoffMs(config);
  const cutoffIso = cutoffMs !== null ? new Date(cutoffMs).toISOString() : null;
  const timezoneShort = getTimezoneShortLabel(config.timezone);

  if (!config.enabled || config.status === 'paused' || config.status === 'ended') {
    return {
      config,
      isActive: false,
      isExpired: config.status === 'ended' || (cutoffMs !== null && nowMs >= cutoffMs),
      isBeforeStart: false,
      cutoffMs,
      cutoffIso,
      startMs,
      timezoneShort,
      remainingMs: 0,
    };
  }

  const isBeforeStart = startMs !== null && nowMs < startMs;
  const isExpired = cutoffMs !== null && nowMs >= cutoffMs;
  const isActive = !isBeforeStart && !isExpired;
  const remainingMs = isActive && cutoffMs !== null ? Math.max(0, cutoffMs - nowMs) : 0;

  return {
    config,
    isActive,
    isExpired,
    isBeforeStart,
    cutoffMs,
    cutoffIso,
    startMs,
    timezoneShort,
    remainingMs,
  };
}

export interface ResolvedPackagePricing {
  package: TrainingPackageOption;
  packageOption: TrainingPackageOption;
  promo: EvaluatedPromoState;
  normalPrice: number;
  promoPrice: number;
  effectivePrice: number;
  savings: number;
  savingsPercentage: number;
  isPromoApplied: boolean;
  isPromoActive: boolean;
  pricingTier: 'early_bird' | 'normal';
  showStrikethrough: boolean;
  showSavings: boolean;
}

export function resolvePackagePricing(
  pkg: TrainingPackageOption,
  promoState: EvaluatedPromoState,
): ResolvedPackagePricing;
export function resolvePackagePricing(
  pkg: TrainingPackageOption,
  program: Program | null | undefined,
  nowMs: number,
): ResolvedPackagePricing;
export function resolvePackagePricing(
  pkg: TrainingPackageOption,
  promoOrProgram: EvaluatedPromoState | Program | null | undefined,
  nowMs?: number,
): ResolvedPackagePricing {
  const promoState: EvaluatedPromoState =
    promoOrProgram && typeof promoOrProgram === 'object' && 'isActive' in promoOrProgram && 'config' in promoOrProgram
      ? promoOrProgram
      : evaluateProgramPromo(promoOrProgram as Program | null | undefined, nowMs ?? Date.now());

  const normalPrice = Math.max(
    0,
    Number(typeof pkg.normalPrice === 'number' ? pkg.normalPrice : pkg.price) || 0,
  );
  const rawPromoPrice = Math.max(
    0,
    Number(typeof pkg.promoPrice === 'number' ? pkg.promoPrice : pkg.price) || 0,
  );
  const promoPrice = Math.min(normalPrice, rawPromoPrice);
  const hasRealDiscount = promoPrice < normalPrice;
  const isPromoApplied = promoState.isActive && hasRealDiscount;
  const effectivePrice = isPromoApplied ? promoPrice : normalPrice;
  // Dynamically calculated: NEVER hardcoded
  const savings = isPromoApplied ? Math.max(0, normalPrice - promoPrice) : 0;
  const savingsPercentage =
    isPromoApplied && normalPrice > 0 ? Math.round((savings / normalPrice) * 100) : 0;

  return {
    package: pkg,
    packageOption: pkg,
    promo: promoState,
    normalPrice,
    promoPrice,
    effectivePrice,
    savings,
    savingsPercentage,
    isPromoApplied,
    isPromoActive: isPromoApplied,
    pricingTier: isPromoApplied ? 'early_bird' : 'normal',
    showStrikethrough: isPromoApplied && promoState.config.showStrikethrough,
    showSavings: isPromoApplied && promoState.config.showSavings && savings > 0,
  };
}

export function resolveProgramPackagePricings(
  packages: TrainingPackageOption[],
  program: Program | null | undefined,
  nowMs: number,
): {
  promo: EvaluatedPromoState;
  items: ResolvedPackagePricing[];
  packages: ResolvedPackagePricing[];
  hasAnyActivePromo: boolean;
  startingEffectivePrice: number;
  startingNormalPrice: number;
  lowestEffectivePrice: number;
  lowestNormalPrice: number;
  highestSavings: number;
} {
  const promo = evaluateProgramPromo(program, nowMs);
  const items = packages.map((pkg) => resolvePackagePricing(pkg, promo));
  const hasAnyActivePromo = items.some((item) => item.isPromoApplied);
  const startingEffectivePrice =
    items.length > 0 ? Math.min(...items.map((item) => item.effectivePrice)) : 0;
  const startingNormalPrice =
    items.length > 0 ? Math.min(...items.map((item) => item.normalPrice)) : 0;
  const highestSavings =
    items.length > 0 ? Math.max(...items.map((item) => item.savings)) : 0;

  return {
    promo,
    items,
    packages: items,
    hasAnyActivePromo,
    startingEffectivePrice,
    startingNormalPrice,
    lowestEffectivePrice: startingEffectivePrice,
    lowestNormalPrice: startingNormalPrice,
    highestSavings,
  };
}

/**
 * Computes invoice expiry timestamp ISO.
 * Early Bird invoices are STRICTLY capped so they never expire past the promo cutoff.
 */
export function computeInvoiceExpiresAt(
  nowMs: number,
  reservationHours: number,
  promoState: EvaluatedPromoState,
  isPromoApplied: boolean,
): string {
  const standardExpiryMs = nowMs + Math.max(1, reservationHours || 48) * 3600 * 1000;
  if (isPromoApplied && promoState.cutoffMs !== null) {
    // Cap at inclusive promo deadline (cutoffMs - 1000 = 23:59:59 WIB)
    const inclusiveDeadlineMs = Math.max(nowMs, promoState.cutoffMs - 1000);
    return new Date(Math.min(standardExpiryMs, inclusiveDeadlineMs)).toISOString();
  }
  return new Date(standardExpiryMs).toISOString();
}

/**
 * Checks if a transfer date string (YYYY-MM-DD) or upload timestamp falls within the promo window.
 */
export function isTransferDateWithinPromo(
  transferDate: string | undefined,
  promo: ProgramPromoConfig,
): boolean {
  if (!promo.enabled || !promo.endDate || !/^\d{4}-\d{2}-\d{2}$/.test(promo.endDate.trim())) {
    return false;
  }
  if (!transferDate || !/^\d{4}-\d{2}-\d{2}/.test(transferDate.trim())) {
    return false;
  }
  const cleanTransferDate = transferDate.trim().slice(0, 10);
  if (promo.startDate && /^\d{4}-\d{2}-\d{2}$/.test(promo.startDate.trim())) {
    if (cleanTransferDate < promo.startDate.trim()) return false;
  }
  return cleanTransferDate <= promo.endDate.trim();
}

export interface InvoiceValidityCheck {
  isEarlyBirdInvoice: boolean;
  isExpiredEarlyBird: boolean;
  currentExpectedPrice: number;
  normalPrice: number;
  requiredNormalPrice: number;
  promoPrice: number;
  requiresRepricingToNormal: boolean;
  reasonMessage: string;
  reason: string;
}

/**
 * Evaluates whether an existing registration/ticket invoice is still valid for Early Bird pricing
 * or must be re-priced to Normal price (Scenario C & E protection).
 */
export function evaluateInvoiceValidity(
  record: Pick<
    Registration | RegistrationTicket,
    'amount' | 'packageCode' | 'paymentStatus' | 'pricingTier' | 'normalPrice' | 'invoiceExpiresAt'
  >,
  pkg: TrainingPackageOption | null,
  program: Program | null | undefined,
  nowMs: number,
): InvoiceValidityCheck {
  const promoState = evaluateProgramPromo(program, nowMs);
  const pkgNormal = pkg
    ? Math.max(0, Number(typeof pkg.normalPrice === 'number' ? pkg.normalPrice : pkg.price) || 0)
    : Math.max(0, Number(record.normalPrice ?? record.amount) || 0);
  const pkgPromo = pkg
    ? Math.max(0, Number(typeof pkg.promoPrice === 'number' ? pkg.promoPrice : pkg.price) || 0)
    : Math.max(0, Number(record.amount) || 0);

  const isHistoricalPaid = record.paymentStatus === 'lunas';
  const isWaitingVerification = record.paymentStatus === 'menunggu_verifikasi';
  const isUnpaid =
    record.paymentStatus === 'belum_unggah' ||
    record.paymentStatus === 'ditolak' ||
    record.paymentStatus === 'minta_bukti_ulang';

  const isEarlyBirdInvoice =
    record.pricingTier === 'early_bird' ||
    (pkgPromo < pkgNormal && Number(record.amount) < pkgNormal);

  // Scenario E: Historical paid transactions are NEVER altered
  if (isHistoricalPaid) {
    return {
      isEarlyBirdInvoice,
      isExpiredEarlyBird: false,
      currentExpectedPrice: Number(record.amount) || pkgNormal,
      normalPrice: pkgNormal,
      requiredNormalPrice: pkgNormal,
      promoPrice: pkgPromo,
      requiresRepricingToNormal: false,
      reasonMessage: '',
      reason: '',
    };
  }

  // Waiting verification: preserve recorded amount until admin checks actual transfer date (Scenario D)
  if (isWaitingVerification) {
    return {
      isEarlyBirdInvoice,
      isExpiredEarlyBird: false,
      currentExpectedPrice: Number(record.amount) || pkgNormal,
      normalPrice: pkgNormal,
      requiredNormalPrice: pkgNormal,
      promoPrice: pkgPromo,
      requiresRepricingToNormal: false,
      reasonMessage: '',
      reason: '',
    };
  }

  // Scenario C: Registered before deadline, unpaid after deadline -> Early Bird expired, Normal price applies
  const invoiceExpiryMs = record.invoiceExpiresAt ? new Date(record.invoiceExpiresAt).getTime() : NaN;
  const pastInvoiceExpiry = !Number.isNaN(invoiceExpiryMs) && nowMs >= invoiceExpiryMs;
  const promoEnded = promoState.isExpired || !promoState.isActive;

  if (isUnpaid && isEarlyBirdInvoice && (promoEnded || pastInvoiceExpiry) && pkgNormal > Number(record.amount)) {
    const deadlineText = promoState.config.endDate
      ? formatIndoDateShort(promoState.config.endDate)
      : 'batas promo';
    const msg = `Masa pembayaran Early Bird (${deadlineText} pukul ${(promoState.config.endTime || '23:59:59').slice(0, 5)} ${promoState.timezoneShort}) telah berakhir. Invoice Early Bird sebelumnya sudah kedaluwarsa dan tagihan diperbarui ke harga normal.`;
    return {
      isEarlyBirdInvoice: true,
      isExpiredEarlyBird: true,
      currentExpectedPrice: pkgNormal,
      normalPrice: pkgNormal,
      requiredNormalPrice: pkgNormal,
      promoPrice: pkgPromo,
      requiresRepricingToNormal: true,
      reasonMessage: msg,
      reason: msg,
    };
  }

  return {
    isEarlyBirdInvoice,
    isExpiredEarlyBird: false,
    currentExpectedPrice: Number(record.amount) || (promoState.isActive ? pkgPromo : pkgNormal),
    normalPrice: pkgNormal,
    requiredNormalPrice: pkgNormal,
    promoPrice: pkgPromo,
    requiresRepricingToNormal: false,
    reasonMessage: '',
    reason: '',
  };
}

export interface PaymentVerificationPricingAssessment {
  expectedAmount: number;
  transferAmount: number;
  remainingBalance: number;
  overpayment: number;
  qualifiesForEarlyBird: boolean;
  pricingTierApplied: 'early_bird' | 'normal';
  badgeLabel: string;
  tone: 'emerald' | 'amber' | 'rose' | 'slate';
  explanation: string;
}

/**
 * Evaluates a submitted payment proof for Admin Verification (Scenarios C, D, E & partial payments).
 * Uses verifiable transferDate & paidWithinPromoWindow rather than admin verification timestamp!
 */
export function assessPaymentForVerification(
  payment: Pick<
    Payment,
    'transferDate' | 'transferAmount' | 'paidWithinPromoWindow' | 'expectedAmountAtPayment' | 'verificationStatus'
  >,
  registration: Pick<Registration, 'amount' | 'packageCode' | 'pricingTier' | 'paymentStatus'> | null,
  pkg: TrainingPackageOption | null,
  program: Program | null | undefined,
): PaymentVerificationPricingAssessment {
  const promo = getProgramPromoConfig(program);
  const pkgNormal = pkg
    ? Math.max(0, Number(typeof pkg.normalPrice === 'number' ? pkg.normalPrice : pkg.price) || 0)
    : Number(registration?.amount || 0);
  const pkgPromo = pkg
    ? Math.max(0, Number(typeof pkg.promoPrice === 'number' ? pkg.promoPrice : pkg.price) || 0)
    : Number(registration?.amount || 0);
  const hasPromoConfig = promo.enabled && pkgPromo < pkgNormal;

  const transferAmount = Math.max(0, Number(payment.transferAmount || 0));

  // Scenario E: Already verified LUNAS -> lock historical price forever
  if (payment.verificationStatus === 'lunas' || registration?.paymentStatus === 'lunas') {
    const lockedAmount = Number(registration?.amount || payment.expectedAmountAtPayment || transferAmount);
    const tier: 'early_bird' | 'normal' =
      registration?.pricingTier === 'early_bird' || (hasPromoConfig && lockedAmount < pkgNormal)
        ? 'early_bird'
        : 'normal';
    return {
      expectedAmount: lockedAmount,
      transferAmount,
      remainingBalance: Math.max(0, lockedAmount - transferAmount),
      overpayment: Math.max(0, transferAmount - lockedAmount),
      qualifiesForEarlyBird: tier === 'early_bird',
      pricingTierApplied: tier,
      badgeLabel: tier === 'early_bird' ? 'Terkunci: Harga Early Bird' : 'Terkunci: Harga Normal',
      tone: 'emerald',
      explanation: 'Transaksi sudah diverifikasi LUNAS; nominal historis dikunci dan tidak berubah.',
    };
  }

  if (!hasPromoConfig) {
    const expected = Number(registration?.amount || pkgNormal);
    const remaining = Math.max(0, expected - transferAmount);
    const over = Math.max(0, transferAmount - expected);
    return {
      expectedAmount: expected,
      transferAmount,
      remainingBalance: remaining,
      overpayment: over,
      qualifiesForEarlyBird: false,
      pricingTierApplied: 'normal',
      badgeLabel: remaining > 0 ? 'Pembayaran Kurang / Sebagian' : 'Nominal Sesuai Tagihan',
      tone: remaining > 0 ? 'amber' : 'emerald',
      explanation:
        remaining > 0
          ? 'Nominal transfer lebih kecil dari total tagihan. Catat pembayaran masuk dan konfirmasi pelunasan sisa tagihan.'
          : 'Nominal transfer sesuai dengan tagihan paket terdaftar.',
    };
  }

  // Scenario D vs Scenario C: Check verifiable transferDate against promo deadline!
  const transferWithinPromo = isTransferDateWithinPromo(payment.transferDate, promo);
  const qualifiesForEarlyBird = transferWithinPromo;
  const expectedAmount = qualifiesForEarlyBird ? pkgPromo : pkgNormal;
  const remainingBalance = Math.max(0, expectedAmount - transferAmount);
  const overpayment = Math.max(0, transferAmount - expectedAmount);

  if (qualifiesForEarlyBird) {
    if (remainingBalance === 0) {
      return {
        expectedAmount,
        transferAmount,
        remainingBalance: 0,
        overpayment,
        qualifiesForEarlyBird: true,
        pricingTierApplied: 'early_bird',
        badgeLabel: 'Memenuhi Syarat Early Bird',
        tone: 'emerald',
        explanation: `Tanggal transfer (${payment.transferDate}) masih dalam masa Early Bird (maks. ${formatIndoDateShort(promo.endDate)}). Harga Early Bird tetap berlaku meskipun diverifikasi setelah batas promo.`,
      };
    }
    return {
      expectedAmount,
      transferAmount,
      remainingBalance,
      overpayment: 0,
      qualifiesForEarlyBird: true,
      pricingTierApplied: 'early_bird',
      badgeLabel: 'Pembayaran Sebagian (Belum Lunas)',
      tone: 'amber',
      explanation: `Tanggal transfer dalam masa Early Bird, namun nominal belum penuh. Pembayaran tercatat tetap disimpan; terdapat sisa tagihan yang perlu diperiksa admin.`,
    };
  }

  // Transfer date is AFTER promo deadline (Scenario C)
  if (remainingBalance > 0) {
    return {
      expectedAmount,
      transferAmount,
      remainingBalance,
      overpayment: 0,
      qualifiesForEarlyBird: false,
      pricingTierApplied: 'normal',
      badgeLabel: 'Transfer Lewat Batas Early Bird — Harga Normal Berlaku',
      tone: 'rose',
      explanation: `Tanggal transfer (${payment.transferDate}) melewati batas Early Bird (${formatIndoDateShort(promo.endDate)}). Harga normal berlaku; pembayaran yang sudah masuk tetap dicatat dengan sisa tagihan di bawah.`,
    };
  }

  return {
    expectedAmount,
    transferAmount,
    remainingBalance: 0,
    overpayment,
    qualifiesForEarlyBird: false,
    pricingTierApplied: 'normal',
    badgeLabel: 'Harga Normal (Penuh)',
    tone: 'emerald',
    explanation: `Tanggal transfer (${payment.transferDate}) setelah masa Early Bird dan nominal telah sesuai harga normal.`,
  };
}

const ID_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatIndoDateShort(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec((isoDate || '').trim());
  if (!m) return isoDate || '';
  const year = m[1];
  const monthIdx = Number(m[2]) - 1;
  const day = Number(m[3]);
  const monthName = ID_MONTHS[monthIdx] || m[2];
  return `${day} ${monthName} ${year}`;
}

export function formatNextDayIndo(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec((isoDate || '').trim());
  if (!m) return '';
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + 1));
  const nextIso = dt.toISOString().slice(0, 10);
  return formatIndoDateShort(nextIso);
}
