import fs from 'node:fs';
import path from 'node:path';

export interface OffensiveTermsDatabase {
  version: number;
  updatedAt: string;
  religiousSlursAndBlasphemy: string[];
  vulgarAndAbusive: string[];
  codedAndEvasionPatterns: string[];
}

const DATA_DIR = path.resolve(process.env.LUMINA_DATA_DIR?.trim() || path.join(process.cwd(), 'data'));
const TERMS_FILE = path.join(DATA_DIR, 'offensive-terms.json');

const DEFAULT_OFFENSIVE_TERMS: OffensiveTermsDatabase = {
  version: 1,
  updatedAt: new Date().toISOString(),
  religiousSlursAndBlasphemy: [
    'dracu',
    'dracului',
    'dracii',
    'satana',
    'satanist',
    'blestemat',
    'blestematilor',
    'afurisit',
    'afurisitilor',
    'sectant',
    'sectanti',
    'sectantilor',
    'pocait infect',
    'pocaiti infecti',
    'fanatici religiosi',
    'bigot',
    'bigoti',
    'bigotilor',
    'habotnic',
    'habotnici',
    'habotnicilor',
    'pupator de moaste',
    'pupatori de moaste',
    'spalati pe creier',
    'spalat pe creier',
    'mincinosule de popa',
    'popi hoti',
    'popa hot',
    'escroci religiosi',
    'sarlatani in sutana',
    'dumnezeul tau',
    'christosul tau',
    'hristosul tau',
    'biserica hotilor',
    'biserica infecta',
    'religie de rahat',
    'religie de cacat',
    'religie stupida',
    'basme religioase',
    'biblia e o mizerie',
    'credinta e pentru prosti',
    'crestini prosti',
    'crestini idioti',
    'crestini tampiti',
    'eretici infecti',
    'pagani jegosi',
    'blasfemie',
    'spurcat',
    'spurcatilor',
    'necurat',
    'iadul sa va inghita',
    'arde-v-ar iadul',
    'mergeti in iad',
    'du-te in iad',
    'duceti-va naibii',
    'du-te dracului',
    'la dracu',
    'naiba',
    'javre religioase',
    'caini de crestini',
    'porci de popi',
    'porci de pastori',
    'pastor hot',
    'pastori hoti',
    'fatarnici infecti',
    'ipocriti mizerabili',
  ],
  vulgarAndAbusive: [
    'pula',
    'pulii',
    'pizda',
    'muie',
    'muist',
    'curva',
    'curve',
    'curvar',
    'fut',
    'fute',
    'futut',
    'futu-va',
    'cacat',
    'rahat',
    'pisa',
    'pisat',
    'coi',
    'coaie',
    'labagiu',
    'bulangiu',
    'poponar',
    'retardat',
    'retard',
    'handicapat',
    'idiot',
    'idioti',
    'idiotilor',
    'imbecil',
    'imbecili',
    'cretin',
    'cretini',
    'tampit',
    'tampiti',
    'dobitoc',
    'dobitoci',
    'bou',
    'boule',
    'prost',
    'prosti',
    'prostule',
    'prostilor',
    'nesimtit',
    'nesimtiti',
    'nesimtitule',
    'jeg',
    'jegos',
    'jegosi',
    'gunoi',
    'gunoaie',
    'mizerie',
    'mizerabil',
    'scarnavie',
    'javra',
    'javre',
    'animal',
    'animalule',
    'jigodie',
    'jigodii',
    'ticalos',
    'ticalosi',
    'nenorocit',
    'nenorociti',
    'fraier',
    'fraieri',
    'zdreanta',
    'tarfa',
    'panarama',
    'drac',
    'scursura',
    'parazit',
    'paraziti',
    'gunoiule',
    'sa mori',
    'mori',
    'te omor',
    'va omor',
    'batut',
    'bataie',
    'dement',
    'nebun',
    'psihopat',
    'schizofrenic',
    'fuck',
    'shit',
    'bitch',
    'asshole',
    'bastard',
    'idiot',
  ],
  codedAndEvasionPatterns: [
    'f m m',
    'fmm',
    'fgm',
    'fgt',
    'sugi',
    's*gi',
    'p*la',
    'p**a',
    'pizd*',
    'm*ie',
    'dr*cu',
    'c*cat',
    'r*hat',
    'pr*st',
    'id*ot',
    't*mpit',
    'b*tch',
    'f*ck',
    'sh*t',
    '666',
    's4t4n',
    'dr4cu',
    'p0pa',
    'p0cait',
    's3ctant',
    'pr0st',
    'id10t',
    't4mpit',
    'j3g',
    'm0ri',
    'cr3stin prost',
  ],
};

let cachedDb: OffensiveTermsDatabase | null = null;

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadOffensiveTermsDb(): OffensiveTermsDatabase {
  if (cachedDb) return cachedDb;
  ensureDataDir();

  if (fs.existsSync(TERMS_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(TERMS_FILE, 'utf-8')) as Partial<OffensiveTermsDatabase>;
      if (
        Array.isArray(parsed.religiousSlursAndBlasphemy) &&
        Array.isArray(parsed.vulgarAndAbusive) &&
        Array.isArray(parsed.codedAndEvasionPatterns)
      ) {
        cachedDb = {
          version: Number(parsed.version) || 1,
          updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
          religiousSlursAndBlasphemy: parsed.religiousSlursAndBlasphemy,
          vulgarAndAbusive: parsed.vulgarAndAbusive,
          codedAndEvasionPatterns: parsed.codedAndEvasionPatterns,
        };
        return cachedDb;
      }
    } catch {
      // Dacă fișierul e corupt, îl recreăm cu setul implicit
    }
  }

  fs.writeFileSync(TERMS_FILE, JSON.stringify(DEFAULT_OFFENSIVE_TERMS, null, 2), 'utf-8');
  cachedDb = DEFAULT_OFFENSIVE_TERMS;
  return cachedDb;
}

export function normalizeTextForModeration(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/@/g, 'a')
    .replace(/\$/g, 's')
    .replace(/([a-z])\1{2,}/g, '$1$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function compactNoSpaces(input: string): string {
  return normalizeTextForModeration(input).replace(/[^a-z0-9]/g, '');
}

export interface LocalTermMatchResult {
  matchedTerms: string[];
  hasSuspiciousSymbols: boolean;
  suspiciousTokenCount: number;
}

export function scanAgainstOffensiveDb(rawComment: string): LocalTermMatchResult {
  const db = loadOffensiveTermsDb();
  const normalized = normalizeTextForModeration(rawComment);
  const compact = compactNoSpaces(rawComment);
  const tokens = normalized.split(/[^a-z0-9*]+/).filter(Boolean);

  const matched = new Set<string>();

  const allTerms = [
    ...db.religiousSlursAndBlasphemy,
    ...db.vulgarAndAbusive,
    ...db.codedAndEvasionPatterns,
  ];

  for (const term of allTerms) {
    const normTerm = normalizeTextForModeration(term);
    if (!normTerm) continue;

    if (normTerm.includes('*')) {
      const escaped = normTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\*/g, '[a-z0-9*@#$]');
      const re = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
      if (re.test(rawComment.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''))) {
        matched.add(term);
      }
      continue;
    }

    if (normTerm.includes(' ')) {
      if (normalized.includes(normTerm)) {
        matched.add(term);
      }
    } else if (normTerm.length >= 4) {
      const wordRe = new RegExp(`(^|[^a-z0-9])${normTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`);
      if (wordRe.test(normalized) || (normTerm.length >= 6 && compact.includes(normTerm))) {
        matched.add(term);
      }
    } else if (tokens.includes(normTerm)) {
      matched.add(term);
    }
  }

  // Detectează cuvinte mascate prin simboluri sau litere despărțite (ex: "p.r.o.s.t" sau "d*r*c")
  const hasSuspiciousSymbols = /([a-zA-Z][*._\-!@#$%^&+]{1,2}[a-zA-Z])|(\b[a-zA-Z](?:\s+[a-zA-Z]){3,}\b)/.test(
    rawComment
  );

  // Numărăm token-urile cu amestec suspect de litere + cifre/simboluri
  const suspiciousTokens = rawComment
    .split(/\s+/)
    .filter((tok) => tok.length >= 3 && /[a-zA-Z]/.test(tok) && /[*#@$0-9_]/.test(tok) && !/^https?:\/\//i.test(tok));

  return {
    matchedTerms: Array.from(matched),
    hasSuspiciousSymbols,
    suspiciousTokenCount: suspiciousTokens.length,
  };
}
