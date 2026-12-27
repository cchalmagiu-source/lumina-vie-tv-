export type CurrencyCode = 'RON' | 'EUR' | 'USD' | 'GBP';
export type StripeCurrency = 'RON' | 'EUR' | 'USD';
export type SchedulePeriod = 'dimineata' | 'dupa-amiaza' | 'seara';

export interface ShowItem {
  id: string;
  slug: string;
  orderNumber: string;
  title: string;
  shortDescription: string;
  editorialOverview: string;
  themes: string[];
  image?: string;
  imageAlt?: string;
  artworkVariant?: 'editorial-truth';
  broadcastTime?: string;
  periodLabel?: string;
  hasVideoGallery?: boolean;
  imageObjectPosition?: string;
}

export interface ScheduleSlot {
  id: string;
  time: string;
  title: string;
  showSlug: string;
  period: SchedulePeriod;
  periodLabel: string;
}

export interface DaySchedule {
  dayId: string;
  dayLabel: string;
  slots: ScheduleSlot[];
}

export interface BankAccount {
  currency: CurrencyCode;
  currencyName: string;
  bank: string;
  iban: string;
}

export interface VisionMilestone {
  phase: string;
  timeframe: string;
  title: string;
  description: string;
  status: 'active' | 'upcoming' | 'future';
}

export interface NewsArticle {
  id: string;
  title: string;
  source: string;
  summary: string;
  publishedAt: string;
  imageUrl?: string;
  articleUrl: string;
  category?: string;
}

export const HERO_IMAGE = {
  src: '/src/assets/images/hero_golden_fellowship_1797938614213.jpg',
  alt: 'Comunitate adunată în lumină caldă de apus pe o pajiște senină, simbol al speranței și părtășiei la Lumina Vie TV',
};

export const STUDIO_IMAGE = {
  src: '/src/assets/images/hero_lumina_vie_1797938115803.jpg',
  alt: 'Studio modern de televiziune Lumina Vie TV luminat natural de razele calde ale dimineții',
};

export interface HeroBannerItem {
  id: string;
  image: string;
  imageAlt: string;
  title: string;
  subtitle: string;
  description: string;
  primaryCtaLabel: string;
  primaryCtaTo: string;
  secondaryCtaLabel: string;
  secondaryCtaTo: string;
  objectPosition?: string;
}

/**
 * Bannere rotative pentru prima pagină (schimbare automată la 5 secunde).
 */
export const HERO_BANNERS: HeroBannerItem[] = [
  {
    id: 'lumina-speranta',
    image: HERO_IMAGE.src,
    imageAlt: HERO_IMAGE.alt,
    title: 'Lumina care aduce speranță în fiecare casă.',
    subtitle: 'O televiziune creștină nondenominațională, pentru toți oamenii',
    description:
      'Evanghelia Domnului Isus Hristos, transmisă cu adevăr, dragoste și credință.',
    primaryCtaLabel: 'Urmărește TV Live',
    primaryCtaTo: '/tv-live',
    secondaryCtaLabel: 'Susține misiunea',
    secondaryCtaTo: '/doneaza',
    objectPosition: 'object-center',
  },
  {
    id: 'cuvant-pace',
    image: '/src/assets/images/news_bible_study_1798273689700.jpg',
    imageAlt: 'Sfânta Scriptură deschisă în lumină caldă naturală, semn al păcii și înțelepciunii',
    title: 'Cuvântul care aduce pace și direcție.',
    subtitle: 'Lumina care aduce speranță prin învățătură biblică zilnică',
    description:
      'Devoționale și emisiuni întemeiate pe Sfânta Scriptură, pentru fiecare zi.',
    primaryCtaLabel: 'De vorbă cu Iisus',
    primaryCtaTo: '/emisiuni/de-vorba-cu-iisus',
    secondaryCtaLabel: 'Vezi emisiunile',
    secondaryCtaTo: '/emisiuni',
    objectPosition: 'object-center',
  },
  {
    id: 'rugaciune-familie',
    image: '/src/assets/images/news_family_prayer_1798273691719.jpg',
    imageAlt: 'Familie unită în rugăciune în lumina caldă a căminului',
    title: 'Rugăciune și nădejde pentru fiecare familie.',
    subtitle: 'Lumina care aduce speranță în inimile celor dragi',
    description:
      'Programe curate, pline de căldură și încurajare, potrivite pentru toată casa.',
    primaryCtaLabel: 'Program TV',
    primaryCtaTo: '/program-tv',
    secondaryCtaLabel: 'Scrie-ne',
    secondaryCtaTo: '/contact',
    objectPosition: 'object-center',
  },
  {
    id: 'marturii-vii',
    image: '/src/assets/images/banner_marturii_fellowship_1798403396227.jpg',
    imageAlt: 'Comunitate creștină adunată în închinare și părtășie cu fața spre cruce și cântăreți',
    title: 'Mărturii reale despre credință vie.',
    subtitle: 'Lumina care aduce speranță prin vieți transformate',
    description:
      'Oameni adevărați care povestesc cum Dumnezeu lucrează și astăzi cu putere și har.',
    primaryCtaLabel: 'Descoperă Supranatural',
    primaryCtaTo: '/emisiuni/supranatural',
    secondaryCtaLabel: 'Știri creștine',
    secondaryCtaTo: '/stiri',
    objectPosition: 'object-center',
  },
  {
    id: 'televiziune-gratuita',
    image: '/src/assets/images/news_monastery_sunrise_1798273709901.jpg',
    imageAlt: 'Răsărit liniștit peste dealurile României, simbol al speranței și al unui nou început',
    title: 'O lumină aprinsă gratuit pentru toți.',
    subtitle: 'Lumina care aduce speranță în România și pretutindeni',
    description:
      'Emisia online, studioul și programele pregătite pentru a rămâne gratuite pentru fiecare privitor.',
    primaryCtaLabel: 'Urmărește TV Live',
    primaryCtaTo: '/tv-live',
    secondaryCtaLabel: 'Susține misiunea',
    secondaryCtaTo: '/doneaza',
    objectPosition: 'object-center',
  },
];

/**
 * URL-ul clipului video popup pentru pagina de pornire (ex: '/assets/videos/intro.mp4' sau link direct HTTPS MP4).
 * Rămâne gol până când este furnizat clipul oficial; popup-ul se activează automat odată completat.
 */
export const HOME_INTRO_VIDEO_URL = '';

export const ORGANIZATION = {
  brandName: 'Lumina Vie TV',
  legalName: 'Asociația Centru Creștin Hălmagiu',
  cui: '55999818',
  bankName: 'Banca Transilvania',
  paymentReference: 'Donație Lumina Vie TV',
  paymentReferenceFull: 'La detaliile plății scrie: Donație Lumina Vie TV.',
  email: 'info@luminavietv.ro',
  phone: '0772211762',
  phoneHref: 'tel:+40772211762',
  whatsappDisplay: '0772211762',
  whatsappUrl: 'https://wa.me/40772211762',
  whatsappMessageUrl:
    'https://wa.me/40772211762?text=Bun%C4%83%20ziua%2C%20a%C8%99%20dori%20s%C4%83%20iau%20leg%C4%83tura%20cu%20echipa%20Lumina%20Vie%20TV.',
  youtubeUrl: 'https://www.youtube.com/@LuminaVieTV',
  facebookUrl: 'https://www.facebook.com/luminavietv/',
  website: 'https://luminavietv.ro/',
  tagline: 'O televiziune creștină nondenominațională, pentru toți oamenii.',
  copyright: '© Asociația Centru Creștin Hălmagiu. Toate drepturile rezervate.',
  address: 'Calea Moților 108, Hălmagiu, jud. Arad, cod poștal 317160',
  addressNote: 'Calea Moților 108, Hălmagiu, jud. Arad, cod poștal 317160',
  livePendingMessage: 'Postul TV este în construcție — deocamdată nu emitem live, iar programul va urma.',
};

export const BANK_ACCOUNTS: BankAccount[] = [
  {
    currency: 'RON',
    currencyName: 'Cont în Lei (RON)',
    bank: 'Banca Transilvania',
    iban: 'RO71 BTRL RONC RT0D J040 1901',
  },
  {
    currency: 'EUR',
    currencyName: 'Cont în Euro (EUR)',
    bank: 'Banca Transilvania',
    iban: 'RO18 BTRL EURC RT0D J040 1901',
  },
  {
    currency: 'USD',
    currencyName: 'Cont în Dolari (USD)',
    bank: 'Banca Transilvania',
    iban: 'RO30 BTRL USDC RT0D J040 1901',
  },
  {
    currency: 'GBP',
    currencyName: 'Cont în Lire Sterline (GBP)',
    bank: 'Banca Transilvania',
    iban: 'RO86 BTRL GBPC RT0D J040 1901',
  },
];

export function formatAllBankDetailsText(): string {
  const accountsLines = BANK_ACCOUNTS.map(
    (account) => `Cont ${account.currency}: ${account.iban}`
  ).join('\n');

  return [
    `Titular: ${ORGANIZATION.legalName}`,
    `CUI: ${ORGANIZATION.cui}`,
    `Banca: ${ORGANIZATION.bankName}`,
    '',
    accountsLines,
    '',
    ORGANIZATION.paymentReferenceFull,
  ].join('\n');
}

export const SHOWS: ShowItem[] = [
  {
    id: 'de-vorba-cu-iisus',
    slug: 'de-vorba-cu-iisus',
    orderNumber: '01',
    title: 'De vorbă cu Iisus',
    shortDescription: 'Meditații și devoționale zilnice pentru suflet, rugăciune și familie.',
    editorialOverview:
      'O serie caldă de devoționale video zilnice, bazate pe Sfânta Scriptură, gândite să aducă liniște, discernământ și încurajare în viața de zi cu zi și în familie. Episoadele sunt prezentate cu acordul realizatorilor și se actualizează automat.',
    themes: ['Devoțional zilnic', 'Rugăciune și familie', 'Cuvântul lui Dumnezeu'],
    image: '/src/assets/images/show_de_vorba_cu_iisus_1798016127174.jpg',
    imageAlt: 'Biblia deschisă pe o masă de lemn lângă o ceașcă de ceai și un microfon în lumina caldă a dimineții, pentru emisiunea De vorbă cu Iisus',
    hasVideoGallery: true,
    imageObjectPosition: 'object-center',
  },
  {
    id: 'supranatural',
    slug: 'supranatural',
    orderNumber: '02',
    title: 'Supranatural',
    shortDescription: 'Mărturii reale, care arată că Dumnezeu lucrează și astăzi.',
    editorialOverview:
      'O emisiune dedicată relatărilor autentice ale oamenilor care au experimentat intervenția lui Dumnezeu în momente decisive. Fiecare ediție aduce în prim-plan mărturii directe, spuse cu simplitate și sinceritate.',
    themes: ['Mărturii reale', 'Credință vie', 'Speranță în încercări'],
    image: '/src/assets/images/show_mod_supranatural_1797939517959.jpg',
    imageAlt: 'Moderatorul emisiunii Supranatural ascultând cu atenție un invitat în studioul de televiziune Lumina Vie TV',
    broadcastTime: '19:00',
    periodLabel: 'Seară',
  },
  {
    id: 'lumina-vie',
    slug: 'lumina-vie',
    orderNumber: '03',
    title: 'Lumina Vie',
    shortDescription: 'Evanghelia Mântuitorului Isus Hristos, așa cum este.',
    editorialOverview:
      'Emisiunea centrală a postului prezintă mesajul curat al Evangheliei, întemeiat pe Sfânta Scriptură, cu claritate, dragoste și respect față de fiecare privitor.',
    themes: ['Sfânta Scriptură', 'Mesajul Evangheliei', 'Lumină și adevăr'],
    image: '/src/assets/images/show_mod_lumina_vie_1797939517973.jpg',
    imageAlt: 'Moderatorul emisiunii Lumina Vie prezentând cu Biblia deschisă în studioul luminat natural',
    broadcastTime: '07:00',
    periodLabel: 'Dimineață',
  },
  {
    id: 'din-intuneric-la-lumina',
    slug: 'din-intuneric-la-lumina',
    orderNumber: '04',
    title: 'Din întuneric la lumină',
    shortDescription: 'Oameni salvați de Dumnezeu își povestesc viața schimbată.',
    editorialOverview:
      'Conversații deschise despre transformare, iertare și un nou început. Invitații împărtășesc modul în care întâlnirea cu Isus Hristos le-a schimbat direcția vieții.',
    themes: ['Transformare', 'Iertare și har', 'Un nou început'],
    image: '/src/assets/images/show_mod_din_intuneric_1797939517394.jpg',
    imageAlt: 'Moderatoarea emisiunii Din întuneric la lumină purtând o discuție deschisă cu un invitat în studio',
    broadcastTime: '17:00',
    periodLabel: 'După-amiază',
  },
  {
    id: 'calea-adevarul-si-viata',
    slug: 'calea-adevarul-si-viata',
    orderNumber: '05',
    title: 'Calea, Adevărul și Viața',
    shortDescription: 'Minunile lui Isus și pașii simpli, biblici, spre mântuire.',
    editorialOverview:
      'O călătorie limpede prin Evanghelii, care pune în lumină minunile Domnului Isus și oferă repere biblice clare pentru cei care caută sens, pace și mântuire.',
    themes: ['Minunile lui Isus', 'Învățătură biblică', 'Pași spre mântuire'],
    image: '/src/assets/images/show_mod_calea_adevarul_1797939517932.jpg',
    imageAlt: 'Prezentatorul emisiunii Calea, Adevărul și Viața cu Biblia deschisă în platoul de filmare',
    broadcastTime: '13:00',
    periodLabel: 'După-amiază',
  },
  {
    id: 'adevarul-despre-erezii',
    slug: 'adevarul-despre-erezii',
    orderNumber: '06',
    title: 'Adevărul despre erezii',
    shortDescription: 'Adevărul se spune cu dragoste.',
    editorialOverview:
      'Un spațiu de discernământ biblic și clarificare doctrinară. Abordează subiecte sensibile cu echilibru, blândețe și fidelitate față de Cuvântul lui Dumnezeu.',
    themes: ['Discernământ biblic', 'Claritate', 'Adevăr spus cu dragoste'],
    image: '/src/assets/images/show_mod_adevarul_erezii_1797939517805.jpg',
    imageAlt: 'Doi moderatori discutând calm pe baza Scripturii la masa rotundă din studioul Adevărul despre erezii',
  },
  {
    id: 'marturii-si-miracole',
    slug: 'marturii-si-miracole',
    orderNumber: '07',
    title: 'Mărturii și miracole',
    shortDescription: 'Interviuri cu oameni vindecați și salvați de Dumnezeu.',
    editorialOverview:
      'Interviuri dedicate oamenilor care au trecut prin încercări grele și mărturisesc vindecarea, salvarea și purtarea de grijă a lui Dumnezeu în familiile și viețile lor.',
    themes: ['Vindecare', 'Interviuri autentice', 'Recunoștință'],
    image: '/src/assets/images/show_mod_marturii_miracole_1797939519253.jpg',
    imageAlt: 'Moderatoarea emisiunii Mărturii și miracole intervievând un invitat în atmosfera caldă a studioului',
    broadcastTime: '11:00',
    periodLabel: 'Dimineață',
  },
];

export const BASE_SCHEDULE_SLOTS: ScheduleSlot[] = [
  {
    id: 'slot-0700',
    time: '07:00',
    title: 'Lumina Vie',
    showSlug: 'lumina-vie',
    period: 'dimineata',
    periodLabel: 'Dimineață',
  },
  {
    id: 'slot-1100',
    time: '11:00',
    title: 'Mărturii și miracole',
    showSlug: 'marturii-si-miracole',
    period: 'dimineata',
    periodLabel: 'Dimineață',
  },
  {
    id: 'slot-1300',
    time: '13:00',
    title: 'Calea, Adevărul și Viața',
    showSlug: 'calea-adevarul-si-viata',
    period: 'dupa-amiaza',
    periodLabel: 'După-amiază',
  },
  {
    id: 'slot-1700',
    time: '17:00',
    title: 'Din întuneric la lumină',
    showSlug: 'din-intuneric-la-lumina',
    period: 'dupa-amiaza',
    periodLabel: 'După-amiază',
  },
  {
    id: 'slot-1900',
    time: '19:00',
    title: 'Supranatural',
    showSlug: 'supranatural',
    period: 'seara',
    periodLabel: 'Seară',
  },
];

/**
 * Structură pregătită pentru extindere ulterioară pe zilele săptămânii.
 * Momentan afișează strict programul de bază confirmat, fără ore sau emisiuni inventate.
 */
export const WEEKLY_SCHEDULE: DaySchedule[] = [
  {
    dayId: 'program-de-baza',
    dayLabel: 'Programul zilnic de bază',
    slots: BASE_SCHEDULE_SLOTS,
  },
];

export const VISION_MILESTONES: VisionMilestone[] = [
  {
    phase: '01',
    timeframe: 'ACUM',
    title: 'Emisiuni și programe online',
    description:
      'Construim fundația editorială, pregătim primele emisiuni originale și punem la dispoziție mesajul Evangheliei în mediul online.',
    status: 'active',
  },
  {
    phase: '02',
    timeframe: 'FEBRUARIE–MARTIE 2027',
    title: 'Finalizarea studioului și începerea emisiei live 24/7',
    description:
      'Amenajarea și echiparea completă a studioului de televiziune pentru a putea emite continuu, în direct, spre fiecare casă.',
    status: 'upcoming',
  },
  {
    phase: '03',
    timeframe: 'ULTERIOR',
    title: 'Extinderea emisiei prin cablu și satelit',
    description:
      'Accesibilitate națională și internațională prin rețelele de cablu și satelit, pentru ca mesajul speranței să ajungă cât mai departe.',
    status: 'future',
  },
];

export const VOLUNTEER_AREAS = [
  {
    id: 'filmare',
    label: 'Filmare',
    description: 'Captură video în studio și pe teren pentru interviuri și mărturii.',
  },
  {
    id: 'editare-video',
    label: 'Editare video',
    description: 'Montaj, colorizare și pregătirea emisiunilor pentru difuzare.',
  },
  {
    id: 'traduceri',
    label: 'Traduceri',
    description: 'Subtitrare și traducere de resurse și mărturii în limba română.',
  },
  {
    id: 'interviuri',
    label: 'Interviuri',
    description: 'Pregătirea și realizarea discuțiilor cu invitații emisiunilor.',
  },
  {
    id: 'organizare',
    label: 'Organizare',
    description: 'Coordonarea întâlnirilor, logisticii și calendarului de filmări.',
  },
  {
    id: 'rugaciune',
    label: 'Rugăciune',
    description: 'Susținerea spirituală a echipei, invitaților și a privitorilor.',
  },
  {
    id: 'promovare',
    label: 'Promovare',
    description: 'Comunicare și distribuirea emisiunilor către cei care au nevoie de speranță.',
  },
  {
    id: 'sustinere-financiara',
    label: 'Susținere financiară',
    description: 'Parteneriat lunar sau ocazional pentru studio, echipamente și emisie.',
  },
];

export const PRESET_DONATION_AMOUNTS = [30, 50, 100, 200];

export const STRIPE_CURRENCIES: {
  code: StripeCurrency;
  label: string;
  symbol: string;
  minAmount: number;
  note: string;
}[] = [
  {
    code: 'RON',
    label: 'RON',
    symbol: 'RON',
    minAmount: 30,
    note: 'Minim 30 RON',
  },
  {
    code: 'EUR',
    label: 'EUR',
    symbol: 'EUR',
    minAmount: 6,
    note: 'Minim 6 EUR (echivalent ~30 RON)',
  },
  {
    code: 'USD',
    label: 'USD',
    symbol: 'USD',
    minAmount: 7,
    note: 'Minim 7 USD (echivalent ~30 RON)',
  },
];

export const NAV_LINKS = [
  { label: 'Acasă', path: '/' },
  { label: 'TV Live', path: '/tv-live' },
  { label: 'Emisiuni', path: '/emisiuni' },
  { label: 'Studii Biblice', path: '/studii-biblice' },
  { label: 'Rugăciune', path: '/rugaciune-si-marturii' },
  { label: 'Știri', path: '/stiri' },
  { label: 'Program TV', path: '/program-tv' },
  { label: 'Despre noi', path: '/despre-noi' },
  { label: 'Implică-te', path: '/implica-te' },
];

export interface AndroidAppFeature {
  id: 'tv' | 'radio' | 'verse';
  title: string;
  description: string;
}

export interface AndroidInstallStep {
  stepNumber: string;
  title: string;
  description: string;
}

/**
 * Normalizează linkurile de partajare Google Drive către link direct de descărcare.
 * Păstrează neschimbate URL-urile directe (GitHub Releases, server propriu sau /downloads/...).
 */
export function normalizeApkDownloadUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  const driveFileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveFileMatch?.[1]) {
    return `https://drive.usercontent.google.com/download?id=${driveFileMatch[1]}&export=download&confirm=t`;
  }

  const driveOpenMatch = trimmed.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/);
  if (driveOpenMatch?.[1]) {
    return `https://drive.usercontent.google.com/download?id=${driveOpenMatch[1]}&export=download&confirm=t`;
  }

  return trimmed;
}

const DEFAULT_APK_URL =
  'https://drive.google.com/file/d/1Ni4ZPPBsfpcrBDyqK3qeJvRVT1u4c1yI/view?usp=drivesdk';
const RAW_APK_URL = import.meta.env.VITE_APK_DOWNLOAD_URL || DEFAULT_APK_URL;

export const ANDROID_APP = {
  appName: 'Lumina Vie TV',
  fileName: 'Lumina-Vie-TV.apk',
  sizeLabel: '~49 MB',
  /**
   * Poate fi suprascris prin variabila VITE_APK_DOWNLOAD_URL (link Google Drive, GitHub Releases)
   * sau prin plasarea fișierului în public/downloads/lumina-vie-tv.apk și setarea '/downloads/lumina-vie-tv.apk'.
   */
  downloadUrl: normalizeApkDownloadUrl(RAW_APK_URL),
  pagePath: '/aplicatie',
  canonicalUrl: 'https://luminavietv.ro/aplicatie',
  minAndroid: 'Android 8.0 sau mai nou',
  priceLabel: 'Gratuită',
  pendingNotice:
    'Fișierul APK este pregătit pentru conectare și va fi disponibil pentru descărcare directă imediat după publicarea linkului oficial.',
  features: [
    {
      id: 'tv',
      title: 'TV Live și emisiuni',
      description:
        'Urmărești direct de pe telefon emisiunile Lumina Vie TV și transmisiunea în direct, într-o interfață curată și ușor de folosit.',
    },
    {
      id: 'radio',
      title: 'Radio creștin',
      description:
        'Asculți transmisia audio oriunde te afli — acasă, la drum sau la muncă — cu redare fluentă și clară.',
    },
    {
      id: 'verse',
      title: 'Versetul zilei',
      description:
        'Primești în fiecare zi un verset din Sfânta Scriptură pentru încurajare, meditație și rugăciune.',
    },
  ] as AndroidAppFeature[],
  installSteps: [
    {
      stepNumber: '01',
      title: 'Descarcă fișierul APK',
      description:
        'Apasă butonul „Descarcă aplicația (APK)” direct de pe telefonul tău Android. Dacă browserul afișează o confirmare pentru fișiere APK, apasă „Descarcă oricum”.',
    },
    {
      stepNumber: '02',
      title: 'Deschide fișierul descărcat',
      description:
        'După finalizarea descărcării, apasă pe notificarea din partea de sus a ecranului sau deschide aplicația „Fișiere / Descărcări” și selectează lumina-vie-tv.apk.',
    },
    {
      stepNumber: '03',
      title: 'Permite instalarea aplicației',
      description:
        'Dacă telefonul solicită permisiunea pentru aplicații din afara Google Play, apasă „Setări” și activează opțiunea „Permite din această sursă” pentru browserul folosit.',
    },
    {
      stepNumber: '04',
      title: 'Confirmă instalarea și deschide',
      description:
        'Apasă „Instalează”, așteaptă câteva secunde finalizarea, apoi apasă „Deschide” pentru a folosi Lumina Vie TV pe telefonul tău.',
    },
  ] as AndroidInstallStep[],
};

/**
 * Transmisiune TV externă încorporată direct din sursa publică oficială
 * (fără copiere, proxying sau retransmisie proprie) pe durata construcției studioului Lumina Vie TV.
 */
export const EXTERNAL_LIVE_TV = {
  channelName: 'Rapture Ready TV',
  broadcasterName: 'Eternity Ready LLC',
  partnerName: 'RaptureReady.com',
  sourceUrl: 'https://raptureready.tv/rapture-ready-tv',
  embedUrl: 'https://raptureready.tv/rapture-ready-tv?player=1',
  sourceDomain: 'raptureready.tv',
  languageLabel: 'Limba engleză · 24/7',
  shortDescription:
    'Transmisiune creștină externă (24/7) încărcată direct din playerul oficial încorporabil Rapture Ready TV / Eternity Ready.',
  legalDisclaimer:
    'Acest cadru încorporează direct playerul oficial Rapture Ready TV (raptureready.tv/rapture-ready-tv?player=1), fără copiere, stocare, modificare sau retransmisie din partea Lumina Vie TV. Toate drepturile de autor, mărcile și conținutul aparțin exclusiv Rapture Ready TV / Eternity Ready LLC.',
  takedownNotice:
    'Dacă deținătorul drepturilor solicită eliminarea acestui cadru încorporat, ne poate contacta la info@luminavietv.ro pentru retragere imediată.',
};


