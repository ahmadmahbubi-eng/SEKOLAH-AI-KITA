import { OFFICIAL_PRIMARY_TRAINER_PHOTO } from './defaults';
import type {
  AiToolItem,
  InstitutionProfile,
  LearningTrack,
} from '../types';

export const INSTITUTIONAL_OFFICIAL_LOGO_URL =
  '/assets/aistudio/Logo_Sekolah_AI_Kita_dengan_Ikon_Buku_1abe7621.png';

export const PORTFOLIO_GALLERY_CATEGORIES = [
  'Aplikasi',
  'Website',
  'Landing Page',
  'Desain & Gambar',
  'Video & Animasi',
  'Buku & E-book',
  'AI Agent & Automation',
  'Karya Digital Lainnya',
] as const;

export const PROGRAM_TYPE_OPTIONS = [
  {
    value: 'free_zoom_class',
    label: 'Free Zoom Class',
    shortDesc:
      'Kelas online gratis sebagai sarana berbagi ilmu, mengenal teknologi AI, memperluas wawasan dan membantu masyarakat memulai perjalanan belajar AI.',
  },
  {
    value: 'online_intensive_class',
    label: 'Online Intensive Class',
    shortDesc:
      'Kelas online berbayar dengan pembahasan mendalam, terstruktur dan berorientasi pada praktik serta penguasaan keterampilan tertentu.',
  },
  {
    value: 'offline_intensive_bootcamp',
    label: 'Offline Intensive Bootcamp',
    shortDesc:
      'Pelatihan tatap muka secara intensif bersama mentor, dengan praktik pembuatan proyek, pendampingan dan penyelesaian kendala pembelajaran.',
  },
  {
    value: 'specialized_ai_class',
    label: 'Specialized AI Class',
    shortDesc:
      'Kelas khusus yang berfokus pada satu bidang keterampilan AI sehingga peserta dapat memilih pembelajaran sesuai kebutuhan dan minatnya.',
  },
  {
    value: 'corporate_institutional_training',
    label: 'Corporate & Institutional Training',
    shortDesc:
      'Program pelatihan yang dapat disesuaikan dengan kebutuhan perusahaan, sekolah, pesantren, yayasan, organisasi, UMKM dan instansi pemerintahan.',
  },
] as const;

export const LEARNING_PATH_STAGES = [
  {
    step: '01',
    stage: 'KENALI',
    description:
      'Mengenal teknologi AI, fungsi, manfaat dan berbagai kemungkinan penggunaannya.',
  },
  {
    step: '02',
    stage: 'PAHAMI',
    description:
      'Memahami konsep, metode, alur kerja dan teknik penggunaan tools AI.',
  },
  {
    step: '03',
    stage: 'PRAKTIKKAN',
    description:
      'Belajar melalui proyek nyata dan menyelesaikan berbagai kendala.',
  },
  {
    step: '04',
    stage: 'KUASAI',
    description:
      'Mengembangkan kemampuan untuk menggunakan dan menerapkan AI sesuai kebutuhan secara mandiri.',
  },
  {
    step: '05',
    stage: 'KEMBANGKAN',
    description:
      'Melanjutkan pembelajaran ke bidang lain, meningkatkan keterampilan dan mengembangkan karya baru.',
  },
] as const;

export const CONTACT_INQUIRY_OPTIONS = [
  {
    id: 'informasi-pelatihan',
    title: 'Informasi Pelatihan',
    description: 'Tanyakan jadwal, materi, syarat keikutsertaan, dan alur pendaftaran pelatihan aktif SAKITA.',
    waMessage:
      "Assalamu'alaikum Admin SAKITA, saya ingin mendapatkan informasi mengenai program pelatihan AI yang sedang dibuka di SEKOLAH AI KITA.",
  },
  {
    id: 'konsultasi-program',
    title: 'Konsultasi Program Pembelajaran',
    description: 'Diskusikan bidang AI dan jalur belajar yang paling sesuai dengan profesi serta kebutuhanmu.',
    waMessage:
      "Assalamu'alaikum Admin SAKITA, saya ingin berkonsultasi mengenai pilihan program dan bidang pembelajaran AI yang sesuai dengan kebutuhan saya.",
  },
  {
    id: 'pelatihan-perusahaan',
    title: 'Pelatihan Khusus Perusahaan',
    description: 'Program pelatihan AI yang dirancang khusus untuk tim bisnis, produktivitas kerja, dan operasional perusahaan.',
    waMessage:
      "Assalamu'alaikum Admin SAKITA, kami tertarik mengajukan kerja sama pelatihan AI khusus untuk tim perusahaan kami. Mohon informasinya.",
  },
  {
    id: 'pelatihan-sekolah-pesantren',
    title: 'Pelatihan Sekolah & Pesantren',
    description: 'Pelatihan AI terarah untuk pimpinan, guru, tenaga kependidikan, dan pengelola sekolah maupun pesantren.',
    waMessage:
      "Assalamu'alaikum Admin SAKITA, kami dari sekolah/pesantren ingin berdiskusi mengenai penyelenggaraan pelatihan AI untuk lembaga kami.",
  },
  {
    id: 'pelatihan-pemerintahan',
    title: 'Pelatihan Pemerintahan',
    description: 'Pemanfaatan AI untuk tata kelola administrasi, pelayanan publik, perangkat desa, dan instansi pemerintahan.',
    waMessage:
      "Assalamu'alaikum Admin SAKITA, kami dari instansi pemerintahan/desa ingin berkonsultasi mengenai program pelatihan AI untuk tim kami.",
  },
  {
    id: 'kerjasama-komunitas',
    title: 'Kerja Sama Komunitas',
    description: 'Kolaborasi kelas edukasi AI, Free Zoom Class, atau sesi berbagi ilmu untuk anggota komunitas.',
    waMessage:
      "Assalamu'alaikum Admin SAKITA, kami dari komunitas ingin menjajaki kerja sama kegiatan edukasi atau kelas AI bersama SEKOLAH AI KITA.",
  },
  {
    id: 'kerjasama-kelas',
    title: 'Kerja Sama Penyelenggaraan Kelas',
    description: 'Kolaborasi penyelenggaraan bootcamp, workshop daerah, atau kelas tematik bersama SAKITA.',
    waMessage:
      "Assalamu'alaikum Admin SAKITA, saya ingin mendiskusikan peluang kerja sama penyelenggaraan kelas atau bootcamp bersama SEKOLAH AI KITA.",
  },
] as const;

export const DEFAULT_INSTITUTION_PROFILE: InstitutionProfile = {
  id: 'default',
  brandName: 'SEKOLAH AI KITA',
  shortName: 'SAKITA',
  tagline: 'Belajar. Berkarya. Menghasilkan.',
  homeLabel: 'MENGENAL SAKITA',
  homeHeadline: 'Kami Tidak Hanya Mengajarkan AI.\nKami Membangun Kemandirian.',
  homeDescription:
    'SEKOLAH AI KITA merupakan platform pendidikan dan pelatihan AI yang membantu siapa pun memahami, menguasai dan memanfaatkan teknologi kecerdasan buatan untuk berkarya, meningkatkan produktivitas dan membuka peluang baru.',
  homePrinciples: [
    'BELAJAR SAMPAI PAHAM',
    'BERLATIH SAMPAI MAMPU',
    'BERKARYA SAMPAI MANDIRI',
  ],
  aboutTitle: 'MENGENAL SEKOLAH AI KITA',
  aboutHeadline: 'Bukan Sekadar Mengenal AI,\ntetapi Belajar Menguasainya.',
  whatIsSakitaTitle: 'Apa Itu SEKOLAH AI KITA?',
  whatIsSakitaParagraphs: [
    'SEKOLAH AI KITA, yang disingkat SAKITA, merupakan platform pendidikan dan pelatihan kecerdasan buatan (Artificial Intelligence) yang hadir untuk membantu masyarakat memahami, menguasai dan memanfaatkan teknologi AI secara praktis, produktif dan bertanggung jawab.',
    'Kami percaya bahwa teknologi AI bukan hanya milik programmer, ahli komputer atau perusahaan besar.',
    'AI merupakan teknologi yang dapat dipelajari dan dimanfaatkan oleh siapa pun, apa pun profesi dan latar belakang pendidikannya.',
    'SAKITA hadir untuk menjembatani kesenjangan antara pesatnya perkembangan teknologi AI dan kemampuan masyarakat dalam memanfaatkannya.',
    'Melalui berbagai program pembelajaran online maupun offline, kami ingin membantu setiap orang bertransformasi dari sekadar pengguna teknologi menjadi pribadi yang mampu menciptakan karya, membangun inovasi dan membuka peluang baru dengan bantuan AI.',
  ],
  whyFoundedTitle: 'Mengapa SAKITA Didirikan?',
  whyFoundedParagraphs: [
    'SEKOLAH AI KITA didirikan berangkat dari sebuah kepedulian terhadap masyarakat yang memiliki semangat tinggi untuk belajar AI, tetapi sering kali belum menemukan metode pembelajaran yang tepat.',
    'Tidak sedikit orang yang telah membeli berbagai e-book, mengikuti tutorial, bahkan mengeluarkan biaya ratusan ribu hingga jutaan rupiah untuk mengikuti berbagai pelatihan, tetapi masih mengalami kesulitan ketika harus mempraktikkannya secara mandiri.',
    'Mereka mengenal banyak tools AI, tetapi belum benar-benar memahami cara memanfaatkannya.',
    'Mereka mengikuti berbagai kelas, tetapi masih bingung harus memulai dari mana.',
    'Mereka mendapatkan banyak informasi, tetapi belum mampu mengubah informasi tersebut menjadi sebuah karya nyata.',
    'Bahkan, sebagian orang harus kembali mengeluarkan biaya untuk mempelajari materi yang sebenarnya pernah mereka ikuti sebelumnya.',
    'SAKITA hadir untuk menawarkan pendekatan pembelajaran yang berbeda.',
    'Kami ingin setiap biaya, waktu dan tenaga yang dikeluarkan peserta benar-benar memberikan manfaat berupa pemahaman, keterampilan dan kemampuan untuk berkarya secara mandiri.',
    'Bagi kami, keberhasilan sebuah pelatihan bukan diukur dari banyaknya materi yang disampaikan, melainkan dari sejauh mana peserta memahami dan mampu mempraktikkan ilmu yang telah dipelajarinya.',
  ],
  philosophyHeadline:
    'Belajar Sampai Paham.\nBerlatih Sampai Mampu.\nBerkarya Sampai Mandiri.',
  philosophyParagraphs: [
    'Kami tidak ingin peserta terus-menerus bergantung kepada mentor atau harus berulang kali membayar untuk mempelajari materi yang sama.',
    'Kami ingin peserta memahami satu bidang pembelajaran secara utuh, mulai dari dasar, proses, praktik, penyelesaian masalah hingga mampu mengembangkannya secara mandiri.',
    'Ketika peserta telah menguasai satu bidang, mereka dapat melanjutkan pembelajaran ke bidang AI lainnya.',
    'Dengan demikian, setiap kelas menjadi sebuah langkah kemajuan, bukan sekadar pengulangan.',
  ],
  philosophyPrinciples: [
    'Pemahaman sebelum penggunaan.',
    'Praktik sebelum sekadar teori.',
    'Karya nyata sebagai target pembelajaran.',
    'Kemandirian sebagai tujuan.',
    'Pengembangan keterampilan berkelanjutan.',
  ],
  philosophyNote:
    'Setiap peserta memiliki kemampuan dan kecepatan belajar yang berbeda. Oleh karena itu, pembelajaran dirancang secara bertahap, terarah dan berorientasi pada penguasaan keterampilan.',
  vision:
    'Menjadi platform pendidikan dan pelatihan AI yang membantu masyarakat Indonesia menguasai teknologi kecerdasan buatan secara praktis, mandiri, produktif, beretika dan berkelanjutan.',
  missions: [
    'Membuka akses pembelajaran AI bagi berbagai kalangan masyarakat.',
    'Menghadirkan pelatihan yang terarah, aplikatif dan berorientasi pada penguasaan keterampilan.',
    'Membantu masyarakat menghasilkan karya dan inovasi melalui teknologi AI.',
    'Mendorong kemandirian digital bagi individu, pelaku usaha dan lembaga.',
    'Membantu masyarakat mengembangkan peluang ekonomi melalui keterampilan AI.',
    'Membangun budaya pembelajaran teknologi yang bertanggung jawab dan beretika.',
    'Mengembangkan komunitas pembelajar AI yang saling berbagi ilmu, pengalaman dan inspirasi.',
  ],
  advantagesTitle: 'Mengapa Belajar Bersama SAKITA?',
  advantages: [
    {
      title: 'BERORIENTASI PADA PENGUASAAN',
      description:
        'Peserta tidak hanya mengetahui, tetapi diarahkan untuk memahami dan mempraktikkan materi.',
    },
    {
      title: 'BELAJAR BERSAMA PRAKTISI',
      description:
        'Mengutamakan pengalaman praktik, pemecahan masalah dan karya nyata.',
    },
    {
      title: 'RAMAH BAGI PEMULA',
      description: 'Tidak harus memiliki latar belakang teknologi informasi.',
    },
    {
      title: 'BERBASIS PROYEK',
      description: 'Pembelajaran diarahkan pada karya yang relevan dengan kebutuhan.',
    },
    {
      title: 'TIDAK TERIKAT PADA SATU TOOLS',
      description:
        'Mengenal berbagai teknologi AI sesuai fungsi dan perkembangan.',
    },
    {
      title: 'PEMBELAJARAN BERKELANJUTAN',
      description:
        'Setelah menguasai satu bidang, peserta dapat melanjutkan ke bidang keterampilan lainnya.',
    },
    {
      title: 'MENDORONG KEMANDIRIAN',
      description:
        'Membantu peserta memiliki kemampuan untuk belajar, berinovasi dan berkarya secara mandiri.',
    },
  ],
  founderLabel: 'MEET OUR FOUNDER',
  founderTitle: 'Mengenal Founder SAKITA',
  founderName: 'Ahmad Mahbubi Ansori, S.H., M.Pd.',
  founderRole: 'Founder SEKOLAH AI KITA',
  founderProfession: 'Ustadz, Pendidik, Penulis & Praktisi AI',
  founderPhotoUrl: OFFICIAL_PRIMARY_TRAINER_PHOTO,
  founderBioParagraphs: [
    'SEKOLAH AI KITA didirikan oleh Ahmad Mahbubi Ansori, seorang pendidik dan praktisi AI yang memiliki kepedulian terhadap pengembangan sumber daya manusia serta pemanfaatan teknologi dalam kehidupan, pendidikan dan dunia usaha.',
    'Berangkat dari pengalamannya dalam dunia pendidikan, pengelolaan lembaga, pengembangan aplikasi dan eksplorasi berbagai teknologi AI, beliau melihat bahwa masih banyak masyarakat yang memiliki keinginan besar untuk belajar teknologi, tetapi terkendala metode pembelajaran, biaya dan keterbatasan pendampingan.',
    'Beliau meyakini bahwa ilmu yang bermanfaat bukan sekadar ilmu yang diketahui, melainkan ilmu yang dipahami, diamalkan dan mampu memberikan manfaat bagi kehidupan.',
    'Atas dasar itulah SEKOLAH AI KITA dibangun.',
    'Bukan hanya sebagai tempat menyelenggarakan pelatihan, tetapi sebagai ruang belajar yang membantu masyarakat mengembangkan kemampuan, menemukan potensi dan membangun kemandirian di tengah perkembangan teknologi AI.',
  ],
  founderMessageTitle: 'Pesan dari Founder',
  founderMessageParagraphs: [
    'Saya mendirikan SEKOLAH AI KITA karena ingin semakin banyak orang mampu memahami dan memanfaatkan teknologi AI, bukan hanya menjadi penonton di tengah pesatnya perkembangan teknologi.',
    'Saya melihat banyak orang memiliki semangat belajar yang luar biasa. Mereka membeli e-book, mengikuti berbagai kelas dan mengeluarkan biaya yang tidak sedikit. Namun, terkadang mereka masih belum mendapatkan pemahaman yang cukup untuk berkarya secara mandiri.',
    'Melalui SAKITA, saya ingin menghadirkan pembelajaran yang berbeda.',
    'Jika seseorang belajar membuat aplikasi, kami ingin ia memahami bagaimana membuat aplikasi. Jika ia belajar membuat video, kami ingin ia memahami bagaimana menghasilkan video. Begitu pula dengan bidang AI lainnya.',
    'Saya tidak ingin peserta terus membayar untuk mempelajari hal yang sama.',
    'Saya ingin mereka memahami, menguasai dan menjadi mandiri, kemudian melanjutkan perjalanan belajarnya ke bidang yang lain.',
    'Karena bagi saya, keberhasilan seorang pengajar bukan ketika muridnya terus bergantung kepadanya, tetapi ketika muridnya mampu melangkah dan berkarya secara mandiri.',
    'Semoga SEKOLAH AI KITA menjadi jalan hadirnya ilmu yang bermanfaat, karya yang bernilai dan peluang kebaikan bagi banyak orang.',
  ],
  founderMessageQuote:
    'Keberhasilan seorang pengajar bukan ketika muridnya terus bergantung kepadanya, tetapi ketika muridnya mampu melangkah dan berkarya secara mandiri.',
  closingTitle: 'Mari Bertumbuh Bersama SAKITA.',
  closingParagraphs: [
    'Apa pun profesimu, dari mana pun latar belakangmu, dan sejauh apa pun pemahamanmu tentang teknologi hari ini, selalu ada kesempatan untuk mulai belajar.',
    'Tidak harus menjadi ahli untuk memulai.',
    'Namun, kita harus memulai untuk menjadi lebih ahli.',
    'Mari belajar memahami teknologi, menciptakan karya, mengembangkan potensi dan membuka peluang baru bersama SEKOLAH AI KITA.',
  ],
  closingHeadline: 'Bukan Sekadar Belajar AI.\nBelajar Menguasai AI.',
  contactTitle: 'Mari Bertumbuh Bersama SAKITA.',
  contactWhatsapp: '0851-2163-4560',
  contactWebsite: 'https://sekolahaikita.my.id',
  institutionalCoverUrl: INSTITUTIONAL_OFFICIAL_LOGO_URL,
};

export const DEFAULT_LEARNING_TRACKS: LearningTrack[] = [
  {
    id: 'sakita-ai-developer',
    number: '01',
    name: 'SAKITA AI DEVELOPER',
    fieldTitle: 'AI Application Development',
    description:
      'Pembuatan aplikasi bisnis, UMKM, sekolah, pesantren, pemerintahan, administrasi, keuangan dan aplikasi sesuai kebutuhan.',
    icon: 'Code2',
    orderNumber: 1,
    isActive: true,
    linkedProgramIds: ['sakita-2026-batch-1'],
  },
  {
    id: 'sakita-ai-web',
    number: '02',
    name: 'SAKITA AI WEB',
    fieldTitle: 'Website & Landing Page',
    description:
      'Pembuatan website profesional, landing page marketing, website perusahaan, toko online dan portofolio digital.',
    icon: 'Globe',
    orderNumber: 2,
    isActive: true,
    linkedProgramIds: ['sakita-2026-batch-1'],
  },
  {
    id: 'sakita-ai-design',
    number: '03',
    name: 'SAKITA AI DESIGN',
    fieldTitle: 'Graphic Design & Image Creation',
    description:
      'Pembuatan gambar, desain grafis, flyer, poster, ilustrasi, branding dan konten visual menggunakan AI.',
    icon: 'Palette',
    orderNumber: 3,
    isActive: true,
    linkedProgramIds: [],
  },
  {
    id: 'sakita-ai-motion',
    number: '04',
    name: 'SAKITA AI MOTION',
    fieldTitle: 'Video, Animation & Motion',
    description:
      'Pembuatan video promosi, video edukasi, animasi, motion graphic, video faceless dan storytelling.',
    icon: 'Film',
    orderNumber: 4,
    isActive: true,
    linkedProgramIds: [],
  },
  {
    id: 'sakita-ai-marketing',
    number: '05',
    name: 'SAKITA AI MARKETING',
    fieldTitle: 'Content Creation & Digital Marketing',
    description:
      'Pembuatan konten media sosial, copywriting, naskah video, strategi pemasaran dan personal branding.',
    icon: 'Megaphone',
    orderNumber: 5,
    isActive: true,
    linkedProgramIds: [],
  },
  {
    id: 'sakita-ai-writer',
    number: '06',
    name: 'SAKITA AI WRITER',
    fieldTitle: 'Writing & Productivity',
    description:
      'Penulisan buku, e-book, artikel, proposal, laporan, presentasi, materi pembelajaran dan dokumen profesional.',
    icon: 'BookOpen',
    orderNumber: 6,
    isActive: true,
    linkedProgramIds: [],
  },
  {
    id: 'sakita-ai-automation',
    number: '07',
    name: 'SAKITA AI AUTOMATION',
    fieldTitle: 'AI Agent & Workflow Automation',
    description:
      'Pengembangan AI Agent, asisten virtual, otomatisasi pekerjaan dan berbagai alur kerja digital.',
    icon: 'Workflow',
    orderNumber: 7,
    isActive: true,
    linkedProgramIds: [],
  },
  {
    id: 'sakita-ai-voice',
    number: '08',
    name: 'SAKITA AI VOICE',
    fieldTitle: 'Voice & Audio Production',
    description:
      'Pembuatan voice-over, narasi audio, pengolahan suara dan produksi audio menggunakan AI.',
    icon: 'Mic',
    orderNumber: 8,
    isActive: true,
    linkedProgramIds: [],
  },
  {
    id: 'sakita-ai-education',
    number: '09',
    name: 'SAKITA AI EDUCATION',
    fieldTitle: 'Education & Professional Development',
    description:
      'Pemanfaatan AI untuk pendidikan, penelitian, administrasi, pembelajaran dan produktivitas berbagai profesi.',
    icon: 'GraduationCap',
    orderNumber: 9,
    isActive: true,
    linkedProgramIds: ['sakita-2026-batch-1'],
  },
  {
    id: 'sakita-ai-business',
    number: '10',
    name: 'SAKITA AI BUSINESS',
    fieldTitle: 'Digital Business & Entrepreneurship',
    description:
      'Pengembangan produk digital, jasa profesional, inovasi bisnis dan peluang usaha berbasis AI.',
    icon: 'Briefcase',
    orderNumber: 10,
    isActive: true,
    linkedProgramIds: [],
  },
];

export const AI_TOOL_CATEGORY_LABELS = {
  assistant_productivity: {
    code: 'A',
    title: 'AI ASSISTANT & PRODUCTIVITY',
    subtitle: 'Riset, penulisan, analisis, strategi, dan peningkatan produktivitas harian.',
  },
  application_development: {
    code: 'B',
    title: 'AI APPLICATION DEVELOPMENT',
    subtitle: 'Perancangan dan pembuatan aplikasi, website, dan sistem digital modern.',
  },
  creative_multimedia: {
    code: 'C',
    title: 'AI CREATIVE & MULTIMEDIA',
    subtitle: 'Desain visual, gambar, video, animasi, dan produksi audio kreatif.',
  },
} as const;

export const DEFAULT_AI_TOOLS: AiToolItem[] = [
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    category: 'assistant_productivity',
    description: 'Asisten AI serbaguna untuk riset, penulisan, perumusan ide, dan analisis kerja.',
    logoUrl: '',
    officialUrl: 'https://chatgpt.com',
    orderNumber: 1,
    isActive: true,
  },
  {
    id: 'google-gemini',
    name: 'Google Gemini',
    category: 'assistant_productivity',
    description: 'Model AI multimodal Google untuk produktivitas dokumen, penalaran, dan kolaborasi.',
    logoUrl: '',
    officialUrl: 'https://gemini.google.com',
    orderNumber: 2,
    isActive: true,
  },
  {
    id: 'claude',
    name: 'Claude',
    category: 'assistant_productivity',
    description: 'Asisten AI yang kuat untuk penulisan mendalam, analisis struktur, dan penalaran sistematis.',
    logoUrl: '',
    officialUrl: 'https://claude.ai',
    orderNumber: 3,
    isActive: true,
  },
  {
    id: 'lovable',
    name: 'Lovable',
    category: 'application_development',
    description: 'Platform pembuatan aplikasi web modern berbasis AI dari deskripsi kebutuhan nyata.',
    logoUrl: '',
    officialUrl: 'https://lovable.dev',
    orderNumber: 4,
    isActive: true,
  },
  {
    id: 'emergent',
    name: 'Emergent',
    category: 'application_development',
    description: 'Lingkungan pengembangan aplikasi berbasis AI agent untuk membangun produk digital.',
    logoUrl: '',
    officialUrl: 'https://emergent.sh',
    orderNumber: 5,
    isActive: true,
  },
  {
    id: 'google-ai-studio',
    name: 'Google AI Studio',
    category: 'application_development',
    description: 'Studio pengembangan aplikasi dan prototipe AI secara cepat menggunakan model Gemini.',
    logoUrl: '',
    officialUrl: 'https://aistudio.google.com',
    orderNumber: 6,
    isActive: true,
  },
  {
    id: 'google-antigravity',
    name: 'Google Antigravity',
    category: 'application_development',
    description: 'Lingkungan pengembangan agentic modern untuk merancang dan menyempurnakan aplikasi.',
    logoUrl: '',
    officialUrl: '',
    orderNumber: 7,
    isActive: true,
  },
  {
    id: 'google-flow',
    name: 'Google Flow',
    category: 'creative_multimedia',
    description: 'Platform produksi visual dan video kreatif berbasis AI untuk storytelling modern.',
    logoUrl: '',
    officialUrl: 'https://labs.google/flow',
    orderNumber: 8,
    isActive: true,
  },
  {
    id: 'canva-ai',
    name: 'Canva AI',
    category: 'creative_multimedia',
    description: 'Desain grafis, presentasi, poster, dan aset visual profesional yang dipercepat AI.',
    logoUrl: '',
    officialUrl: 'https://www.canva.com',
    orderNumber: 9,
    isActive: true,
  },
  {
    id: 'multimedia-ai-lainnya',
    name: 'Tools Gambar, Video & Audio Lainnya',
    category: 'creative_multimedia',
    description: 'Berbagai perangkat kreatif AI lain yang dipilih sesuai kebutuhan produksi visual dan audio.',
    logoUrl: '',
    officialUrl: '',
    orderNumber: 10,
    isActive: true,
  },
];
