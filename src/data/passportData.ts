export type InkColorId = 'cobalt' | 'vermilion' | 'emerald' | 'charcoal' | 'gold';

export interface InkPigment {
  id: InkColorId;
  label: string;
  hex: string;
  glow: string;
}

export const INK_PIGMENTS: InkPigment[] = [
  { id: 'cobalt', label: 'Passport Cobalt', hex: '#3848E5', glow: 'rgba(56, 72, 229, 0.35)' },
  { id: 'vermilion', label: 'Coral Ink', hex: '#EA5D5B', glow: 'rgba(234, 93, 91, 0.35)' },
  { id: 'emerald', label: 'Mint Customs', hex: '#1B9B74', glow: 'rgba(27, 155, 116, 0.35)' },
  { id: 'charcoal', label: 'Exit Charcoal', hex: '#181A1F', glow: 'rgba(24, 26, 31, 0.35)' },
  { id: 'gold', label: 'Foil Gold', hex: '#C6972C', glow: 'rgba(198, 151, 44, 0.38)' },
];

export type StampShape = 'circle' | 'hex' | 'rect' | 'postage' | 'seal';

export interface StampDefinition {
  id: string;
  title: string;
  portCode: string;
  subtitle: string;
  issueDate: string;
  shape: StampShape;
  defaultInk: InkColorId;
  projectId?: string;
  spreadTarget?: number;
  uvMessage: string;
}

export interface ProjectEntry {
  id: string;
  repoName: string;
  title: string;
  spreadNumber: number;
  classification: string;
  language: string;
  year: string;
  monthTag: string;
  updatedAt: string;
  summary: string;
  details: string[];
  metrics: string;
  repoUrl: string;
  liveUrl?: string;
  stampId: string;
  stars: number;
  forks: number;
}

export interface PlacedStamp {
  uid: string;
  stampId: string;
  pageIndex: number; // 1..14 across 7 spreads
  xPercent: number;
  yPercent: number;
  rotation: number;
  ink: InkColorId;
  placedAt: string;
}

export interface MonthStampRecord {
  month: string;
  active: boolean;
  countLabel: string;
  highlight?: boolean;
  spreadTarget?: number;
  stampId?: string;
}

export function getDynamicAge(referenceDate = new Date()): number {
  const y = 2009;
  const m = 5;
  const d = 29;
  let age = referenceDate.getFullYear() - y;
  if (
    referenceDate.getMonth() < m ||
    (referenceDate.getMonth() === m && referenceDate.getDate() < d)
  ) {
    age -= 1;
  }
  return age;
}

export const PASSPORT_HOLDER = {
  surname: 'GIRISHKRISHNA',
  givenNames: 'VARUN',
  fullName: 'Varun Girishkrishna',
  handle: 'gkvarun',
  homePort: 'Chennai, India',
  passportNumber: 'PORT2026GKV',
  issueYear: '2026',
  activeDays: '12',
  reposCount: '7',
  memberSince: 'Jul 2020',
  githubUrl: 'https://github.com/gkvarun',
  portraitUrl: 'https://github.com/gkvarun.png?size=600',
  mrzLine1: 'PORTFOLIO<<VARUN<<GIRISHKRISHNA<<<<<<<<<<<',
  mrzLine2: 'GKV<<ART<AND<DEV<<CHENNAI<<INDIA<<<<<2026',
};

export const MONTH_TIMELINE: MonthStampRecord[] = [
  { month: 'JAN', active: false, countLabel: 'NOT STARTED' },
  { month: 'FEB', active: false, countLabel: 'NOT STARTED' },
  { month: 'MAR', active: false, countLabel: 'NOT STARTED' },
  { month: 'APR', active: false, countLabel: 'NOT STARTED' },
  { month: 'MAY', active: true, countLabel: '1 REPO', spreadTarget: 5, stampId: 'stamp-portfolio' },
  { month: 'JUN', active: false, countLabel: 'NOT STARTED' },
  { month: 'JUL', active: false, countLabel: 'NOT STARTED' },
  { month: 'AUG', active: false, countLabel: 'NOT STARTED' },
  { month: 'SEP', active: true, countLabel: '3 REPOS', spreadTarget: 3, stampId: 'stamp-flappyrl' },
  { month: 'OCT', active: true, countLabel: '1 REPO', spreadTarget: 4, stampId: 'stamp-paperselect' },
  { month: 'NOV', active: false, countLabel: 'NOT STARTED' },
  { month: 'DEC', active: true, countLabel: '3 REPOS', highlight: true, spreadTarget: 3, stampId: 'stamp-paperpulse' },
];

export const STAMP_DEFINITIONS: StampDefinition[] = [
  {
    id: 'stamp-paperpulse',
    title: 'PAPERFISHER',
    portCode: 'PF-28K',
    subtitle: 'PAST PAPERS & TOPICAL',
    issueDate: 'DEC 11',
    shape: 'postage',
    defaultInk: 'cobalt',
    projectId: 'paperpulse-analysed-questions',
    spreadTarget: 3,
    uvMessage: 'PAPERFISHER.GKVARUN2009.WORKERS.DEV',
  },
  {
    id: 'stamp-flappyrl',
    title: 'NEURAL FLIGHT',
    portCode: 'DQN-13',
    subtitle: 'PYTHON RL',
    issueDate: 'SEP 22',
    shape: 'postage',
    defaultInk: 'vermilion',
    projectId: 'FlappyBirdRL',
    spreadTarget: 3,
    uvMessage: '13-PARAM STATE VECTOR · POLICY LOOP',
  },
  {
    id: 'stamp-9626js',
    title: 'WEB REF',
    portCode: '9626-JS',
    subtitle: 'CAMBRIDGE P4',
    issueDate: 'DEC 10',
    shape: 'postage',
    defaultInk: 'gold',
    projectId: '9626_JS',
    spreadTarget: 4,
    uvMessage: 'SECTION 21.1 · VARUN.DEV/9626_JS',
  },
  {
    id: 'stamp-apphide',
    title: 'BIOMETRIC',
    portCode: 'APPHIDE',
    subtitle: 'PYQT6 GATE',
    issueDate: 'SEP 23',
    shape: 'postage',
    defaultInk: 'emerald',
    projectId: 'AppHide',
    spreadTarget: 4,
    uvMessage: 'USERCONSENTVERIFIER · WIN32COM',
  },
  {
    id: 'stamp-paperselect',
    title: 'MV3 OPENER',
    portCode: 'CAIE-PDF',
    subtitle: 'CHROME EXT',
    issueDate: 'OCT 14',
    shape: 'postage',
    defaultInk: 'cobalt',
    projectId: 'PaperSelect-V1.0',
    spreadTarget: 4,
    uvMessage: 'PAPACAMBRIDGE ROUTE · SERIES/VARIANT',
  },
  {
    id: 'stamp-portfolio',
    title: 'KINETIC ART',
    portCode: 'MAA-ART',
    subtitle: 'CHENNAI',
    issueDate: 'MAY 12',
    shape: 'postage',
    defaultInk: 'vermilion',
    projectId: 'portfolio',
    spreadTarget: 5,
    uvMessage: 'CHENNAI STUDIO · GARAMOND KINETICS',
  },
  {
    id: 'stamp-steady',
    title: 'STEADY BUILDER',
    portCode: 'IN FLOW',
    subtitle: 'GKVARUN 2026',
    issueDate: '2026',
    shape: 'circle',
    defaultInk: 'vermilion',
    spreadTarget: 2,
    uvMessage: '7 REPOSITORIES · CHENNAI PORT',
  },
  {
    id: 'stamp-repeat',
    title: 'REPEAT SHIPPER',
    portCode: 'DISPATCH',
    subtitle: 'GITHUB 2026',
    issueDate: '2026',
    shape: 'hex',
    defaultInk: 'cobalt',
    spreadTarget: 6,
    uvMessage: 'OUT IN THE WORLD · 7 REPOS',
  },
  {
    id: 'stamp-exit',
    title: 'EXIT 2026',
    portCode: 'CLEARED',
    subtitle: 'GKVARUN',
    issueDate: '2026',
    shape: 'rect',
    defaultInk: 'charcoal',
    spreadTarget: 7,
    uvMessage: 'SHIP IT IN 2027 · VERIFIED',
  },
  {
    id: 'stamp-renewed',
    title: 'RENEWED',
    portCode: '2027',
    subtitle: 'BUILDER PASS',
    issueDate: '2027',
    shape: 'seal',
    defaultInk: 'gold',
    projectId: 'Kanso',
    spreadTarget: 7,
    uvMessage: 'KANSO · NEXT BUILD CYCLE',
  },
];

export const INITIAL_PROJECTS: ProjectEntry[] = [
  {
    id: 'paperpulse-analysed-questions',
    repoName: 'paperpulse-analysed-questions',
    title: 'Paperfisher',
    spreadNumber: 3,
    classification: 'Past-Paper & Topical Web App',
    language: 'Web App · JSONL Dataset',
    year: '2026',
    monthTag: 'DEC',
    updatedAt: '2026-12-11',
    summary:
      'Cambridge past-paper website featuring Paper Finder, a topical question bank, and a worksheet builder — powered by an included 28,723-question analysed dataset.',
    details: [
      'Full past-paper finder, topical question bank, worksheet builder, and progress tracking.',
      'Includes an analysed dataset of 28,723 tagged questions across 1,968 papers and 197 topics.',
      'Live beta deployed on Cloudflare Workers alongside the open GitHub dataset repository.',
    ],
    metrics: 'Past papers · Topicals · 28,723-question dataset',
    repoUrl: 'https://github.com/gkvarun/paperpulse-analysed-questions',
    liveUrl: 'https://paperfisher.gkvarun2009.workers.dev',
    stampId: 'stamp-paperpulse',
    stars: 0,
    forks: 0,
  },
  {
    id: 'FlappyBirdRL',
    repoName: 'FlappyBirdRL',
    title: 'Flappy Bird Deep Q-Network',
    spreadNumber: 3,
    classification: 'Reinforcement Learning',
    language: 'Python',
    year: '2026',
    monthTag: 'SEP',
    updatedAt: '2026-09-22',
    summary:
      'Autonomous Deep Q-Network agent playing Flappy Bird via a 13-parameter spatial input vector tracking tube gaps, velocity, and normalized altitude.',
    details: [
      '13-feature neural input layer: 5 upper-tube points, 5 lower-tube points, midpoint distance, velocity, and height.',
      'Binary action output predicting Jump vs. Coast at the simulation clock frequency.',
      'Clean separation between physics simulation (game.py) and policy training (flappy_ai.py).',
    ],
    metrics: '13-feature DQN · Python RL loop',
    repoUrl: 'https://github.com/gkvarun/FlappyBirdRL',
    stampId: 'stamp-flappyrl',
    stars: 0,
    forks: 0,
  },
  {
    id: '9626_JS',
    repoName: '9626_JS',
    title: 'Cambridge 9626 JS Reference',
    spreadNumber: 4,
    classification: 'Educational Web Reference',
    language: 'JavaScript',
    year: '2026',
    monthTag: 'DEC',
    updatedAt: '2026-12-10',
    summary:
      'Focused reference website for Cambridge International AS & A Level Information Technology (9626) Paper 4, Section 21.1 Programming for the Web.',
    details: [
      'Maps directly to Cambridge IT 9626 Paper 4 JavaScript syllabus objectives.',
      'Interactive vanilla JS & DOM examples authored for rapid exam revision.',
      'Zero framework dependencies for instant offline-friendly classroom use.',
    ],
    metrics: 'Syllabus 9626 · Section 21.1 · Vanilla JS',
    repoUrl: 'https://github.com/gkvarun/9626_JS',
    stampId: 'stamp-9626js',
    stars: 0,
    forks: 0,
  },
  {
    id: 'AppHide',
    repoName: 'AppHide',
    title: 'AppHide Biometric Locker',
    spreadNumber: 4,
    classification: 'Desktop Security Utility',
    language: 'Python · PyQt6',
    year: '2026',
    monthTag: 'SEP',
    updatedAt: '2026-09-23',
    summary:
      'Windows desktop utility combining PyQt6, Windows Hello UserConsentVerifier biometrics, and win32com automation to discreetly lock and hide applications.',
    details: [
      'Native WinSDK UserConsentVerifier gate requiring fingerprint, PIN, or facial unlock.',
      'Parses Windows shortcut targets and manages Explorer state via win32com.',
      'Global hotkey trigger paired with a multi-tab PyQt6 desktop console.',
    ],
    metrics: 'Windows Hello WinSDK · PyQt6 GUI',
    repoUrl: 'https://github.com/gkvarun/AppHide',
    stampId: 'stamp-apphide',
    stars: 0,
    forks: 0,
  },
  {
    id: 'PaperSelect-V1.0',
    repoName: 'PaperSelect-V1.0',
    title: 'PapaCambridge CAIE Opener',
    spreadNumber: 4,
    classification: 'Chrome Extension MV3',
    language: 'JavaScript · MV3',
    year: '2026',
    monthTag: 'OCT',
    updatedAt: '2026-10-14',
    summary:
      'Chrome Manifest V3 popup extension that resolves and launches Cambridge International past-paper PDFs directly from PapaCambridge by subject, year, series, and variant.',
    details: [
      'Replaces slow directory clicks with a compact subject/series/component selector popup.',
      'Constructs exact PapaCambridge PDF upload URLs and opens them in a new browser tab.',
      'Scoped Manifest V3 permissions with zero background memory footprint.',
    ],
    metrics: 'Manifest V3 · One-click CAIE PDFs',
    repoUrl: 'https://github.com/gkvarun/PaperSelect-V1.0',
    stampId: 'stamp-paperselect',
    stars: 0,
    forks: 0,
  },
  {
    id: 'portfolio',
    repoName: 'portfolio',
    title: 'Kinetic Poster & Art Archive',
    spreadNumber: 5,
    classification: 'Digital Art & Motion',
    language: 'CSS · JavaScript',
    year: '2026',
    monthTag: 'MAY',
    updatedAt: '2026-05-12',
    summary:
      'Kinetic poster and digital artwork portfolio for Varun Girishkrishna from Chennai, India, pairing custom Garamond typography with choreographed motion.',
    details: [
      'Custom Apple Garamond Light headline treatment and intro curtain reveal.',
      'Curated series of kinetic typography posters and digital art compositions.',
    ],
    metrics: 'Chennai Studio · Kinetic Posters',
    repoUrl: 'https://github.com/gkvarun/portfolio',
    stampId: 'stamp-portfolio',
    stars: 0,
    forks: 0,
  },
  {
    id: 'Kanso',
    repoName: 'Kanso',
    title: 'Kanso',
    spreadNumber: 7,
    classification: 'Minimalist Study',
    language: 'Open Source',
    year: '2026',
    monthTag: 'DEC',
    updatedAt: '2026-12-03',
    summary:
      'Minimalist software study anchored in the Japanese design principle of Kanso — clarity through deliberate omission.',
    details: [
      'MIT-licensed minimalist seed repository initiated in December 2026.',
      'Explores structural restraint and essential interface geometry.',
    ],
    metrics: 'MIT License · Essential Structure',
    repoUrl: 'https://github.com/gkvarun/Kanso',
    stampId: 'stamp-renewed',
    stars: 0,
    forks: 0,
  },
];

export const DEFAULT_COLLECTED_STAMP_IDS: string[] = [
  'stamp-paperpulse',
  'stamp-flappyrl',
  'stamp-9626js',
  'stamp-apphide',
  'stamp-paperselect',
  'stamp-portfolio',
  'stamp-steady',
  'stamp-repeat',
];

export const INITIAL_CUSTOM_STAMPS: PlacedStamp[] = [];
