import type { Timestamp } from 'firebase/firestore';

export type PaymentStatus =
  | 'belum_unggah'
  | 'menunggu_verifikasi'
  | 'lunas'
  | 'ditolak'
  | 'minta_bukti_ulang'
  | 'daftar_tunggu';

export type RegistrationStatus =
  | 'pending_payment'
  | 'active'
  | 'waitlist'
  | 'cancelled'
  | 'expired';

export type ProgramStatus = 'open' | 'upcoming' | 'closed' | 'completed' | 'archived' | 'draft';

export type ProgramFormat = 'offline' | 'online' | 'hybrid';

export type ProgramType =
  | 'free_zoom_class'
  | 'online_intensive_class'
  | 'offline_intensive_bootcamp'
  | 'specialized_ai_class'
  | 'corporate_institutional_training';

export type FreeRedirectMode = 'form' | 'whatsapp' | 'confirmation' | 'external';

export type AiToolCategory =
  | 'assistant_productivity'
  | 'application_development'
  | 'creative_multimedia';

export type TrainingPackageCode = string;

export type PromoStatus = 'auto' | 'active' | 'paused' | 'ended';

export interface ProgramPromoConfig {
  enabled: boolean;
  status: PromoStatus;
  name: string;
  title: string;
  description: string;
  normalPriceNotice: string;
  termsNotice: string;
  ctaLabel: string;
  startDate: string;
  endDate: string;
  endTime: string;
  timezone: string;
  showCountdown: boolean;
  showStrikethrough: boolean;
  showSavings: boolean;
}

export interface TrainingPackageOption {
  code: TrainingPackageCode;
  name: string;
  price: number;
  normalPrice?: number;
  promoPrice?: number;
  includesLodging: boolean;
  lodgingShortLabel: string;
  lodgingDetailLabel: string;
  highlightLabel: string;
  ctaLabel: string;
  accent: 'cyan' | 'gold';
  confirmedFacilities: string[];
}

export interface ProgramDaySchedule {
  dayLabel: string;
  dateNote: string;
  focusTitle: string;
  summary: string;
  highlights?: string[];
}

export interface ProjectItem {
  number: string;
  icon: string;
  title: string;
  description: string;
  benefit: string;
}

export type DemoAppStatus = 'demo_tersedia' | 'dalam_pengembangan' | 'segera_hadir';

export type DemoScreenshotSource =
  | 'auto_microlink'
  | 'auto_thumio'
  | 'og_image'
  | 'twitter_image'
  | 'favicon'
  | 'manual'
  | 'static';

export interface DemoAppItem {
  id: string;
  orderNumber: number;
  name: string;
  subtitle: string;
  category: string;
  description: string;
  features: string[];
  icon: string;
  status: DemoAppStatus;
  demoUrl: string;
  screenshotUrl: string;
  isVisible: boolean;
  domain?: string;
  pageTitle?: string;
  metaDescription?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImageUrl?: string;
  faviconUrl?: string;
  screenshotSource?: DemoScreenshotSource;
  previewUpdatedAt?: string;
  videoPreviewUrl?: string;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface SmartPreviewResult {
  ok: true;
  finalUrl: string;
  domain: string;
  name: string;
  subtitle: string;
  pageTitle: string;
  metaDescription: string;
  ogTitle: string;
  ogDescription: string;
  description: string;
  ogImageUrl: string;
  twitterImageUrl: string;
  faviconUrl: string;
  screenshotDataUrl: string;
  screenshotSource: 'auto_microlink' | 'auto_thumio' | 'og_image' | 'twitter_image' | 'favicon';
  screenshotStatus: 'captured' | 'fallback_og' | 'fallback_twitter' | 'fallback_favicon';
  screenshotMessage: string;
  fetchedAt: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface HotelPhotoItem {
  url: string;
  caption: string;
}

export interface MentorProfile {
  enabled: boolean;
  name: string;
  role: string;
  photoUrl: string;
  experience: string;
  bio: string;
}

export interface TrainerExpertiseItem {
  id: string;
  icon: string;
  title: string;
  description: string;
}

export interface TrainerPortfolioItem {
  id: string;
  name: string;
  category: string;
  description: string;
  mainFeatures: string[];
  status: string;
  demoUrl: string;
  screenshotUrl: string;
}

export type TrainerSectionKey =
  | 'expertise'
  | 'background'
  | 'tools'
  | 'portfolio'
  | 'whyLearn'
  | 'statement'
  | 'slogan'
  | 'cta';

export interface TrainerSectionVisibility {
  expertise: boolean;
  background: boolean;
  tools: boolean;
  portfolio: boolean;
  whyLearn: boolean;
  statement: boolean;
  slogan: boolean;
  cta: boolean;
}

export interface TrainerProfile {
  id: string;
  isPrimary: boolean;
  isPublished: boolean;
  displayOrder: number;
  eyebrow: string;
  sectionSubtitle: string;
  roleBadge: string;
  fullName: string;
  titlePrimary: string;
  titleSecondary: string;
  pillarsLabel: string;
  photoUrl: string;
  headline: string;
  subheadline: string;
  bio: string;
  expertiseTitle: string;
  expertiseSubtitle: string;
  expertise: TrainerExpertiseItem[];
  backgroundTitle: string;
  backgroundSubtitle: string;
  background: string[];
  toolsTitle: string;
  toolsDisclaimer: string;
  tools: string[];
  portfolioTitle: string;
  portfolioSubtitle: string;
  portfolio: TrainerPortfolioItem[];
  whyLearnTitle: string;
  whyLearnPoints: string[];
  whyLearnNarrative: string;
  personalStatement: string;
  personalStatementAuthor: string;
  sloganLines: string[];
  sloganEnglish: string;
  ctaHeadline: string;
  ctaSubheadline: string;
  ctaButtonLabel: string;
  sectionVisibility: TrainerSectionVisibility;
  sectionOrder: TrainerSectionKey[];
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface TargetAudienceItem {
  role: string;
  desc: string;
}

export interface Program {
  id: string;
  slug: string;
  name: string;
  batchLabel: string;
  description: string;
  dateLabel: string;
  startDateIso: string;
  endDateIso: string;
  durationLabel: string;
  location: string;
  price: number;
  quota: number;
  confirmedCount: number;
  reservedCount: number;
  waitlistCount: number;
  registrationSeq: number;
  reservationHours: number;
  projectCount: number;
  targetRevenue: number;
  status: ProgramStatus;
  isFeatured: boolean;
  facilities: string[];
  curriculum: ProjectItem[];
  bannerUrl?: string;
  headline?: string;
  subheadline?: string;
  targetAudience?: TargetAudienceItem[];
  category?: string;
  format?: ProgramFormat;
  eventType?: string;
  mentorIds?: string[];
  packages?: TrainingPackageOption[];
  promoConfig?: ProgramPromoConfig;
  daySchedules?: ProgramDaySchedule[];
  whatsappGroupUrl?: string;
  seoTitle?: string;
  seoDescription?: string;
  programType?: ProgramType;
  isFree?: boolean;
  learningTrackId?: string;
  freeRedirectMode?: FreeRedirectMode;
  freeRedirectUrl?: string;
  freeTimeLabel?: string;
  freeTargetAudience?: string;
  city?: string;
  hotelGallery?: HotelPhotoItem[];
  contactWhatsapp?: string;
  whatsappMessage?: string;
  fridayBreakNote?: string;
  freeAccessNote?: string;
  theme?: string;
  regionLabel?: string;
  showQuota?: boolean;
  freeMarketingNarrative?: string[];
  freeSyllabusNote?: string;
  freeExampleApps?: string[];
  freeBonusTitle?: string;
  freeBonusSubtitle?: string;
  freeBonusPoints?: string[];
  freeBonusAuthor?: string;
  freeBonusCoverUrl?: string;
  freeBonusNote?: string;
  freeZoomPrivateUrl?: string;
  freeFaqs?: FaqItem[];
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface Registration {
  id: string;
  registrationNumber: string;
  accessToken: string;
  programId: string;
  programName: string;
  fullName: string;
  gender: 'Laki-laki' | 'Perempuan';
  whatsapp: string;
  email: string;
  institution: string;
  position: string;
  profession?: string;
  trainingGoal?: string;
  infoSource?: string;
  city: string;
  province: string;
  aiExperience: string;
  expectations: string;
  registrationStatus: RegistrationStatus;
  paymentStatus: PaymentStatus;
  amount: number;
  packageCode?: TrainingPackageCode;
  packageName?: string;
  packagePrice?: number;
  includesLodging?: boolean;
  pricingTier?: 'early_bird' | 'normal';
  normalPrice?: number;
  promoDiscount?: number;
  invoiceExpiresAt?: string;
  adminConfirmationStatus?: 'none' | 'needs_confirmation' | 'confirmed';
  adminConfirmationNote?: string;
  rejectionReason: string;
  reservationExpiresAt: string;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface RegistrationTicket {
  accessToken: string;
  registrationId: string;
  registrationNumber: string;
  programId: string;
  programName: string;
  programDates: string;
  programLocation: string;
  fullName: string;
  institution: string;
  profession?: string;
  amount: number;
  packageCode?: TrainingPackageCode;
  packageName?: string;
  packagePrice?: number;
  includesLodging?: boolean;
  pricingTier?: 'early_bird' | 'normal';
  normalPrice?: number;
  promoDiscount?: number;
  invoiceExpiresAt?: string;
  registrationStatus: RegistrationStatus;
  paymentStatus: PaymentStatus;
  rejectionReason: string;
  reservationExpiresAt: string;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface Payment {
  id: string;
  registrationId: string;
  registrationNumber: string;
  accessToken: string;
  programId: string;
  packageCode?: TrainingPackageCode;
  packageName?: string;
  pricingTierAtPayment?: 'early_bird' | 'normal';
  expectedAmountAtPayment?: number;
  paidWithinPromoWindow?: boolean;
  senderName: string;
  senderBank: string;
  transferDate: string;
  transferAmount: number;
  proofFilePath: string;
  proofFileName: string;
  proofMimeType: 'image/jpeg' | 'image/png' | 'application/pdf';
  verificationStatus: 'menunggu_verifikasi' | 'lunas' | 'ditolak' | 'minta_bukti_ulang';
  verifiedBy: string;
  verifiedAt: string;
  rejectionReason: string;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface WebsiteSettings {
  brandName: string;
  brandSubtitle: string;
  tagline: string;
  logoUrl: string;
  heroEyebrow: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroDescription: string;
  bannerUrl: string;
  whatsappNumber: string;
  contactEmail: string;
  privacyPolicy: string;
  termsConditions: string;
  mentor: MentorProfile;
  hotelGallery: HotelPhotoItem[];
  projects: ProjectItem[];
  facilities: string[];
  faqs: FaqItem[];
  updatedAt?: Timestamp | unknown;
}

export interface BankSettings {
  isConfigured: boolean;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  transferInstructions: string;
  updatedAt?: Timestamp | unknown;
}

export interface CommunitySettings {
  communityName: string;
  whatsappInviteUrl: string;
  description: string;
  isActive: boolean;
  updatedAt?: Timestamp | unknown;
}

export interface NotificationSettings {
  adminEmail: string;
  adminWhatsapp: string;
  participantEmailSubject: string;
  participantEmailTemplate: string;
  adminEmailSubject: string;
  adminEmailTemplate: string;
  adminWhatsappTemplate: string;
  verifiedEmailSubject: string;
  verifiedEmailTemplate: string;
  updatedAt?: Timestamp | unknown;
}

export interface NotificationLog {
  id: string;
  eventKey: string;
  channel: 'email_participant' | 'email_admin' | 'whatsapp_admin' | 'email_verified';
  recipient: string;
  subject: string;
  registrationNumber: string;
  status: 'sent' | 'failed' | 'unconfigured' | 'queued';
  attempts: number;
  errorMessage: string;
  payloadSummary: string;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface AuditLog {
  id: string;
  adminUid: string;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt?: Timestamp | unknown;
}

export interface AdminUserRecord {
  uid: string;
  email: string;
  name: string;
  role: 'super_admin' | 'admin';
  active: boolean;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface InstitutionAdvantageItem {
  title: string;
  description: string;
}

export interface InstitutionProfile {
  id: string;
  brandName: string;
  shortName: string;
  tagline: string;
  homeLabel: string;
  homeHeadline: string;
  homeDescription: string;
  homePrinciples: string[];
  aboutTitle: string;
  aboutHeadline: string;
  whatIsSakitaTitle: string;
  whatIsSakitaParagraphs: string[];
  whyFoundedTitle: string;
  whyFoundedParagraphs: string[];
  philosophyHeadline: string;
  philosophyParagraphs: string[];
  philosophyPrinciples: string[];
  philosophyNote: string;
  vision: string;
  missions: string[];
  advantagesTitle: string;
  advantages: InstitutionAdvantageItem[];
  founderLabel: string;
  founderTitle: string;
  founderName: string;
  founderRole: string;
  founderProfession: string;
  founderPhotoUrl: string;
  founderBioParagraphs: string[];
  founderMessageTitle: string;
  founderMessageParagraphs: string[];
  founderMessageQuote: string;
  closingTitle: string;
  closingParagraphs: string[];
  closingHeadline: string;
  contactTitle: string;
  contactWhatsapp: string;
  contactWebsite: string;
  institutionalCoverUrl: string;
  updatedAt?: Timestamp | unknown;
}

export interface LearningTrack {
  id: string;
  number: string;
  name: string;
  fieldTitle: string;
  description: string;
  icon: string;
  orderNumber: number;
  isActive: boolean;
  linkedProgramIds?: string[];
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface AiToolItem {
  id: string;
  name: string;
  category: AiToolCategory;
  description: string;
  logoUrl: string;
  officialUrl: string;
  orderNumber: number;
  isActive: boolean;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface FreeClassRegistration {
  id: string;
  programId: string;
  programName: string;
  fullName: string;
  whatsapp: string;
  email: string;
  profession: string;
  city: string;
  institution?: string;
  createdAt?: Timestamp | unknown;
}

