import type { UiTone } from '@/shared/ui/kit';

/**
 * Canonical fixture source for Arène demo data.
 * Every screen reads from these exports so counts, deadlines and prizes never conflict.
 */
export interface FixtureChallenge {
  readonly id: string;
  readonly title: string;
  readonly category: string;
  readonly status: 'Open' | 'Judging' | 'In progress' | 'Draft' | 'Closed';
  readonly statusTone: UiTone;
  readonly prize: string;
  readonly prizeValue: number;
  readonly closes: string;
  readonly daysLeft: number;
  readonly teams: number;
  readonly submissions: number;
  readonly tags: readonly string[];
  readonly summary: string;
  readonly description: string;
  readonly requirements: readonly { readonly title: string; readonly detail: string }[];
  readonly criteria: readonly { readonly title: string; readonly command: string }[];
  readonly prizes: readonly { readonly rank: number; readonly label: string; readonly amount: string }[];
  readonly deadlineNote: string;
  readonly progress: number;
  readonly posted: string;
  readonly winner?: string;
}

const DEFAULT_REQUIREMENTS = [
  { title: 'Low-latency detection endpoint', detail: 'Respond under 200ms on the evaluation dataset.' },
  { title: 'Documented API contract', detail: 'OpenAPI specification included in the repository.' },
  { title: 'Reproducible test suite', detail: 'Single command to run all acceptance tests.' },
] as const;

const DEFAULT_CRITERIA = [
  { title: 'Detection precision above 92%', command: 'npm test -- precision' },
  { title: 'p95 latency below 200ms', command: 'npm test -- latency' },
] as const;

export const CHALLENGES: readonly FixtureChallenge[] = [
  {
    id: 'ai-tomorrow',
    title: 'AI for Tomorrow',
    category: 'AI & Machine Learning',
    status: 'Open',
    statusTone: 'green',
    prize: '€5,000',
    prizeValue: 5000,
    closes: 'Jan 4',
    daysLeft: 14,
    teams: 14,
    submissions: 8,
    tags: ['api', 'python', 'ml'],
    summary: 'AI & Machine Learning · €5,000 · 14 days left',
    description:
      'Build an API that detects suspicious payment patterns in real time. The solution must handle streaming events, expose a documented endpoint, and meet the acceptance criteria defined by the jury.',
    requirements: DEFAULT_REQUIREMENTS,
    criteria: DEFAULT_CRITERIA,
    prizes: [
      { rank: 1, label: 'Winner', amount: '€5,000' },
      { rank: 2, label: 'Runner up', amount: '€1,500' },
      { rank: 3, label: 'Third place', amount: '€750' },
    ],
    deadlineNote: 'Submissions close on Jan 4, 2026 at 23:59.',
    progress: 62,
    posted: 'Dec 1',
    winner: 'Team Atlas',
  },
  {
    id: 'greentech',
    title: 'GreenTech Challenge',
    category: 'Sustainability',
    status: 'Open',
    statusTone: 'green',
    prize: '€2,500',
    prizeValue: 2500,
    closes: 'Jan 4',
    daysLeft: 14,
    teams: 18,
    submissions: 10,
    tags: ['sustainability', 'green', 'energy'],
    summary: 'Sustainability · €2,500 · 14 days left',
    description:
      'Design a measurable energy or carbon tracking tool for small teams. Solutions are judged on accuracy, usability and a clear path to real-world deployment.',
    requirements: [
      { title: 'Measurable impact model', detail: 'Show how savings or emissions are calculated.' },
      { title: 'Open data ingestion', detail: 'Read from a documented public dataset or CSV upload.' },
      { title: 'Deployment guide', detail: 'Reproducible setup in the repository README.' },
    ],
    criteria: [
      { title: 'Energy model accuracy above 90%', command: 'npm test -- energy' },
      { title: 'Dashboard renders under 2s', command: 'npm test -- render' },
    ],
    prizes: [
      { rank: 1, label: 'Winner', amount: '€2,500' },
      { rank: 2, label: 'Runner up', amount: '€750' },
      { rank: 3, label: 'Third place', amount: '€400' },
    ],
    deadlineNote: 'Submissions close on Jan 4, 2026 at 23:59.',
    progress: 58,
    posted: 'Dec 3',
    winner: 'Nour Rached',
  },
  {
    id: 'build-in-public-weekend',
    title: 'Build in Public Weekend',
    category: 'Open innovation',
    status: 'Open',
    statusTone: 'green',
    prize: '€1,200',
    prizeValue: 1200,
    closes: 'Dec 23',
    daysLeft: 2,
    teams: 42,
    submissions: 30,
    tags: ['open-source', 'community', 'build'],
    summary: 'Open innovation · €1,200 · Closes Dec 23',
    description:
      'Ship a small public tool in one weekend and document the build. The jury rewards clarity of the write-up, usefulness and reproducible commits.',
    requirements: [
      { title: 'Public build log', detail: 'Share progress notes and decisions in the repository.' },
      { title: 'Working demo', detail: 'A runnable entry point with setup instructions.' },
      { title: 'Open-source license', detail: 'Include a recognized license file.' },
    ],
    criteria: [
      { title: 'Build passes from clean checkout', command: 'npm ci && npm test' },
      { title: 'README has setup and demo links', command: 'npm test -- docs' },
    ],
    prizes: [
      { rank: 1, label: 'Winner', amount: '€1,200' },
      { rank: 2, label: 'Runner up', amount: '€400' },
      { rank: 3, label: 'Third place', amount: '€200' },
    ],
    deadlineNote: 'Submissions close on Dec 23, 2025 at 23:59.',
    progress: 78,
    posted: 'Dec 10',
  },
  {
    id: 'accessible-design-system-audit',
    title: 'Accessible design system audit',
    category: 'Frontend',
    status: 'Open',
    statusTone: 'green',
    prize: '€2,800',
    prizeValue: 2800,
    closes: 'Jan 11',
    daysLeft: 21,
    teams: 9,
    submissions: 4,
    tags: ['a11y', 'react'],
    summary: 'Frontend · a11y · €2,800 · 21 days left',
    description:
      'Audit a component library against WCAG 2.2 AA, fix keyboard and contrast issues, and ship a reusable accessibility checklist.',
    requirements: [
      { title: 'Automated axe report', detail: 'Zero critical violations on the sample pages.' },
      { title: 'Keyboard walkthrough', detail: 'Document focus order for every interactive component.' },
      { title: 'Contrast fixes', detail: 'All text and focus indicators meet AA contrast.' },
    ],
    criteria: [
      { title: 'No critical axe violations', command: 'npm test -- a11y' },
      { title: 'Keyboard tests pass', command: 'npm test -- keyboard' },
    ],
    prizes: [
      { rank: 1, label: 'Winner', amount: '€2,800' },
      { rank: 2, label: 'Runner up', amount: '€900' },
      { rank: 3, label: 'Third place', amount: '€450' },
    ],
    deadlineNote: 'Submissions close on Jan 11, 2026 at 23:59.',
    progress: 45,
    posted: 'Dec 5',
  },
  {
    id: 'edge-caching-simulator',
    title: 'Edge caching simulator',
    category: 'Infra',
    status: 'Judging',
    statusTone: 'amber',
    prize: '€3,200',
    prizeValue: 3200,
    closes: 'Dec 21',
    daysLeft: 0,
    teams: 12,
    submissions: 12,
    tags: ['go', 'networking'],
    summary: 'Infra · €3,200 · Closes today',
    description:
      'Model cache hit ratios, eviction policies and origin load for an edge network. The simulator must replay traffic traces deterministically.',
    requirements: [
      { title: 'Deterministic trace replay', detail: 'Same seed produces the same cache metrics.' },
      { title: 'Configurable eviction policy', detail: 'Support LRU and LFU out of the box.' },
      { title: 'Metrics export', detail: 'Expose hit ratio, latency and origin requests.' },
    ],
    criteria: [
      { title: 'Replay produces identical metrics', command: 'go test ./sim/...' },
      { title: 'Hit ratio within 1% of reference', command: 'go test ./metrics/...' },
    ],
    prizes: [
      { rank: 1, label: 'Winner', amount: '€3,200' },
      { rank: 2, label: 'Runner up', amount: '€1,000' },
      { rank: 3, label: 'Third place', amount: '€500' },
    ],
    deadlineNote: 'Submissions closed on Dec 21, 2025 at 23:59.',
    progress: 100,
    posted: 'Nov 24',
  },
  {
    id: 'cli-metrics-jam',
    title: 'Open-source CLI for build metrics',
    category: 'Tooling',
    status: 'In progress',
    statusTone: 'blue',
    prize: '€1,500',
    prizeValue: 1500,
    closes: 'Dec 30',
    daysLeft: 9,
    teams: 16,
    submissions: 6,
    tags: ['cli', 'typescript'],
    summary: 'Tooling · €1,500 · 9 days left',
    description:
      'Create a command-line tool that reads build logs and reports duration, cache hit rate and flaky test frequency.',
    requirements: [
      { title: 'Parse common CI logs', detail: 'Support plain text and JSON line formats.' },
      { title: 'Human and JSON output', detail: 'Provide a --json flag for automation.' },
      { title: 'Installable package', detail: 'Publishable to npm with a clear binary name.' },
    ],
    criteria: [
      { title: 'CLI tests pass', command: 'npm test -- cli' },
      { title: 'JSON output matches schema', command: 'npm test -- schema' },
    ],
    prizes: [
      { rank: 1, label: 'Winner', amount: '€1,500' },
      { rank: 2, label: 'Runner up', amount: '€500' },
      { rank: 3, label: 'Third place', amount: '€250' },
    ],
    deadlineNote: 'Submissions close on Dec 30, 2025 at 23:59.',
    progress: 55,
    posted: 'Dec 6',
  },
  {
    id: 'sustainable-routing-algorithm',
    title: 'Sustainable routing algorithm',
    category: 'Algorithms',
    status: 'In progress',
    statusTone: 'blue',
    prize: '€4,400',
    prizeValue: 4400,
    closes: 'Dec 26',
    daysLeft: 5,
    teams: 11,
    submissions: 5,
    tags: ['graphs', 'java'],
    summary: 'Algorithms · €4,400 · 5 days left',
    description:
      'Find routes that minimise energy use across a weighted graph while respecting latency budgets.',
    requirements: DEFAULT_REQUIREMENTS,
    criteria: DEFAULT_CRITERIA,
    prizes: [
      { rank: 1, label: 'Winner', amount: '€4,400' },
      { rank: 2, label: 'Runner up', amount: '€1,300' },
      { rank: 3, label: 'Third place', amount: '€650' },
    ],
    deadlineNote: 'Submissions close on Dec 26, 2025 at 23:59.',
    progress: 70,
    posted: 'Dec 2',
  },
  {
    id: 'community-health-dashboard',
    title: 'Community health dashboard',
    category: 'Data',
    status: 'Open',
    statusTone: 'green',
    prize: '€2,000',
    prizeValue: 2000,
    closes: 'Jan 8',
    daysLeft: 18,
    teams: 7,
    submissions: 3,
    tags: ['sql', 'viz'],
    summary: 'Data · €2,000 · 18 days left',
    description:
      'Build a dashboard that turns contribution and review data into clear community health signals.',
    requirements: DEFAULT_REQUIREMENTS,
    criteria: DEFAULT_CRITERIA,
    prizes: [
      { rank: 1, label: 'Winner', amount: '€2,000' },
      { rank: 2, label: 'Runner up', amount: '€600' },
      { rank: 3, label: 'Third place', amount: '€300' },
    ],
    deadlineNote: 'Submissions close on Jan 8, 2026 at 23:59.',
    progress: 40,
    posted: 'Dec 8',
  },
];

export const PAGE_SIZE = 6;

export function findChallenge(id: string | null | undefined): FixtureChallenge {
  if (!id || id === 'real-time-fraud-detection-api') {
    return CHALLENGES[0]!;
  }
  return CHALLENGES.find(challenge => challenge.id === id) ?? CHALLENGES[0]!;
}

export interface FixtureBuilder {
  readonly rank: number;
  readonly name: string;
  readonly initials: string;
  readonly average: string;
  readonly evaluations: number;
  readonly badge?: string;
  readonly badgeTone?: UiTone;
  readonly skills: readonly string[];
}

export const LEADERBOARD_BUILDERS: readonly FixtureBuilder[] = [
  { rank: 1, name: 'Lea Amrani', initials: 'LA', average: '94.8', evaluations: 26, badge: 'Winner', badgeTone: 'amber', skills: ['Backend', 'ML'] },
  { rank: 2, name: 'Sami Kader', initials: 'SK', average: '91.2', evaluations: 22, badge: 'Top builder', badgeTone: 'violet', skills: ['Backend', 'Security'] },
  { rank: 3, name: 'Nour Rached', initials: 'NR', average: '89.7', evaluations: 19, badge: 'Rising', badgeTone: 'pink', skills: ['Frontend', 'ML'] },
  { rank: 4, name: 'Yassine M.', initials: 'YM', average: '86.4', evaluations: 17, skills: ['Frontend'] },
  { rank: 5, name: 'Heba B.', initials: 'HB', average: '84.1', evaluations: 15, skills: ['Security'] },
];

export const LEADERBOARD_SKILLS = ['All skills', 'Backend', 'Frontend', 'ML', 'Security'] as const;

export interface FixtureEvaluator {
  readonly rank: number;
  readonly name: string;
  readonly evaluations: number;
  readonly average: string;
  readonly accuracy: string;
  readonly lastActive: string;
}

export const EVALUATORS: readonly FixtureEvaluator[] = [
  { rank: 1, name: 'Rim S.', evaluations: 42, average: '7.8', accuracy: '96%', lastActive: 'Today' },
  { rank: 2, name: 'Jihed R.', evaluations: 36, average: '8.1', accuracy: '94%', lastActive: 'Yesterday' },
  { rank: 3, name: 'Amine I.', evaluations: 31, average: '7.6', accuracy: '92%', lastActive: '2 days ago' },
];

export const CHALLENGE_WINNERS = [
  { challenge: 'AI for Tomorrow', winner: 'Team Atlas', prize: '€5,000', highlight: true },
  { challenge: 'GreenTech Challenge', winner: 'Nour Rached', prize: '€2,500', highlight: false },
] as const;

export interface FixtureRegistration {
  readonly challengeId: string;
  readonly challenge: string;
  readonly status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN';
  readonly tone: UiTone;
  readonly applied: string;
  readonly action: 'Withdraw' | 'View';
}

export const REGISTRATIONS: FixtureRegistration[] = [
  { challengeId: 'ai-tomorrow', challenge: 'AI for Tomorrow', status: 'PENDING', tone: 'amber', applied: 'Dec 18', action: 'Withdraw' },
  { challengeId: 'greentech', challenge: 'GreenTech Challenge', status: 'ACCEPTED', tone: 'green', applied: 'Dec 12', action: 'View' },
  { challengeId: 'build-in-public-weekend', challenge: 'Build in Public Weekend', status: 'REJECTED', tone: 'red', applied: 'Dec 05', action: 'View' },
  { challengeId: 'cli-metrics-jam', challenge: 'CLI Metrics Jam', status: 'WITHDRAWN', tone: 'neutral', applied: 'Nov 29', action: 'View' },
];

export interface FixtureTeam {
  readonly name: string;
  readonly role: 'Owner' | 'Member';
  readonly roleTone: UiTone;
  readonly members: number;
  readonly challenge: string;
  readonly avatars: readonly string[];
}

export const TEAMS: readonly FixtureTeam[] = [
  { name: 'Team Atlas', role: 'Owner', roleTone: 'violet', members: 4, challenge: 'AI for Tomorrow', avatars: ['AM', 'SK', 'NR', '+1'] },
  { name: 'Team Nova', role: 'Member', roleTone: 'pink', members: 3, challenge: 'Build in Public Weekend', avatars: ['YM', 'HB', 'AM'] },
];

export const INVITATIONS = [
  { team: 'Team Orbit', invitedBy: 'Sami Kader', date: 'Dec 19' },
  { team: 'Team Vector', invitedBy: 'Nour Rached', date: 'Dec 17' },
] as const;

export interface FixtureAttentionItem {
  readonly title: string;
  readonly detail: string;
  readonly status: string;
  readonly tone: UiTone;
  readonly route?: string;
}

export const DEV_ATTENTION: readonly FixtureAttentionItem[] = [
  { title: 'Build in Public Weekend', detail: 'Submission closes Dec 23 · Team Nova', status: '2 days', tone: 'amber', route: '/dev/submissions/new' },
  { title: 'fraud-api / main', detail: 'Verification running · 18 passed, 2 failed', status: 'VERIFYING', tone: 'blue', route: '/dev/submissions/sub-1' },
  { title: 'AI for Tomorrow registration', detail: 'Company review pending', status: 'PENDING', tone: 'neutral', route: '/dev/registrations' },
];

export const DEV_ACTIVE_CHALLENGES = [
  { challengeId: 'ai-tomorrow', title: 'AI for Tomorrow', detail: 'AI · Team Atlas · Closes Jan 4', status: '14 days', tone: 'violet' as UiTone },
  { challengeId: 'greentech', title: 'GreenTech Challenge', detail: 'Sustainability · Solo · Closes Jan 4', status: '14 days', tone: 'violet' as UiTone },
  { challengeId: 'build-in-public-weekend', title: 'Build in Public Weekend', detail: 'Open innovation · Team Nova · Closes Dec 23', status: '2 days', tone: 'amber' as UiTone },
] as const;

export interface FixtureSubmissionRow {
  readonly id: string;
  readonly repo: string;
  readonly branch: string;
  readonly sha: string;
  readonly status: 'VERIFYING' | 'PASSED' | 'REJECTED';
  readonly tone: UiTone;
  readonly challenge: string;
}

export const RECENT_SUBMISSIONS: readonly FixtureSubmissionRow[] = [
  { id: 'sub-1', repo: 'fraud-api', branch: 'main', sha: '9f2c1ab7e4d0', status: 'VERIFYING', tone: 'blue', challenge: 'AI for Tomorrow' },
  { id: 'sub-2', repo: 'green-router', branch: 'main', sha: 'c81e02fa19bd', status: 'PASSED', tone: 'green', challenge: 'GreenTech Challenge' },
  { id: 'sub-3', repo: 'cli-metrics', branch: 'main', sha: '7a4b9903dd21', status: 'REJECTED', tone: 'red', challenge: 'CLI Metrics Jam' },
];

export const SUBMISSION_DETAIL = {
  id: 'sub-1',
  repo: 'team/fraud-api',
  branch: 'main',
  title: 'fraud-api / main',
  challenge: 'AI for Tomorrow',
  challengeId: 'ai-tomorrow',
  commitSha: '9f2c1ab7e4d0c83e5a912d7f3b6c0e84a1d2f509',
  shortSha: '9f2c1ab7e4d0',
  repoUrl: 'https://github.com/team/fraud-api',
  status: 'VERIFYING',
  statusTone: 'blue' as UiTone,
  passed: 18,
  failed: 2,
  total: 20,
  coverage: 92,
  progress: 90,
  similarityFlag: true,
  verifiedAt: 'Dec 21, 09:41',
  log: [
    '[09:41:02] installing dependencies',
    '[09:41:14] running acceptance suite',
    '[09:41:25] precision: 94.2% PASS',
    '[09:41:38] p95 latency: 182ms PASS',
    '[09:41:44] signature check: FAIL',
    '[09:41:51] 18 passed, 2 failed',
  ],
  timeline: [
    { title: 'Submitted', meta: 'Dec 21, 09:40' },
    { title: 'Verification started', meta: 'Dec 21, 09:41' },
    { title: 'Verification running', meta: 'Dec 21, 09:42' },
  ],
} as const;

export const COMPANY_APPLICATIONS = [
  { applicant: 'Team Atlas', detail: 'AI for Tomorrow · Dec 18', status: 'pending' as const },
  { applicant: 'Nour Rached', detail: 'GreenTech · Dec 17', status: 'accepted' as const },
  { applicant: 'Team Vector', detail: 'CLI Metrics · Dec 16', status: 'rejected' as const },
] as const;

export const COMPANY_CHALLENGES = [
  { id: 'ai-tomorrow', title: 'AI for Tomorrow', status: 'Open', tone: 'green' as UiTone, applications: 14 },
  { id: 'greentech', title: 'GreenTech Challenge', status: 'Open', tone: 'green' as UiTone, applications: 18 },
  { id: 'cli-metrics-jam', title: 'CLI Metrics Jam', status: 'Draft', tone: 'neutral' as UiTone, applications: 0 },
] as const;

export const MONITORING_APPLICATIONS = [
  { id: 'app-1', applicant: 'Team Atlas', date: 'Dec 18', status: 'PENDING' as const },
  { id: 'app-2', applicant: 'Sami Kader', date: 'Dec 17', status: 'ACCEPTED' as const },
  { id: 'app-3', applicant: 'Team Orbit', date: 'Dec 16', status: 'REJECTED' as const },
] as const;

export const MONITORING_SUBMISSIONS = [
  { id: 'sub-1', repo: 'team/fraud-api', team: 'Team Atlas', date: 'Dec 21', verdict: 'PASS', similarity: 'Flagged' },
  { id: 'sub-2', repo: 'team/green-router', team: 'Team Nova', date: 'Dec 20', verdict: 'PASS', similarity: '—' },
] as const;

export const MONITORING_JURY = [
  { name: 'Rim S.', role: 'Lead evaluator', evaluations: 12, status: 'Active' },
  { name: 'Jihed R.', role: 'Evaluator', evaluations: 9, status: 'Active' },
  { name: 'Amine I.', role: 'Evaluator', evaluations: 7, status: 'Invited' },
] as const;

export interface FixtureQueueRow {
  readonly submissionId: string;
  readonly challenge: string;
  readonly repo: string;
  readonly verdict: 'PASS';
  readonly flagged: boolean;
  readonly submitted: string;
}

export const EXPERT_QUEUE: readonly FixtureQueueRow[] = [
  { submissionId: 'sub-1', challenge: 'AI for Tomorrow', repo: 'team/fraud-api', verdict: 'PASS', flagged: true, submitted: 'Dec 21' },
  { submissionId: 'sub-2', challenge: 'GreenTech Challenge', repo: 'team/green-router', verdict: 'PASS', flagged: false, submitted: 'Dec 20' },
  { submissionId: 'sub-3', challenge: 'CLI Metrics Jam', repo: 'team/cli-metrics', verdict: 'PASS', flagged: false, submitted: 'Dec 19' },
];

export interface FixtureCriterion {
  readonly id: string;
  readonly label: string;
  readonly weight: number;
  readonly max: number;
  readonly initial: number;
  readonly hint: string;
}

export const REVIEW_CRITERIA: readonly FixtureCriterion[] = [
  { id: 'detection', label: 'Detection quality', weight: 0.4, max: 10, initial: 8, hint: 'Weight 40% · max 10' },
  { id: 'api', label: 'API design', weight: 0.3, max: 10, initial: 9, hint: 'Weight 30% · max 10' },
  { id: 'coverage', label: 'Test coverage', weight: 0.3, max: 10, initial: 8, hint: 'Weight 30% · max 10' },
];

export const EXPERT_VERIFICATION = {
  passed: 18,
  failed: 2,
  total: 20,
  coverage: 92,
  log: SUBMISSION_DETAIL.log,
  similar: true,
} as const;

export const ADMIN_DISPUTES = [
  { id: 'D-1043', detail: 'AI for Tomorrow · Plagiarism flag', status: 'Open', tone: 'amber' as UiTone },
  { id: 'D-1042', detail: 'GreenTech · Score appeal', status: 'Review', tone: 'blue' as UiTone },
] as const;

export const ADMIN_METRICS = [
  { value: '2,418', label: 'Users' },
  { value: '04', label: 'Open disputes' },
  { value: '37', label: 'Published' },
  { value: '02', label: 'Verify errors' },
] as const;

export const SYSTEM_HEALTH = [
  { name: 'API Gateway', detail: '/ms1 … /ms6', status: 'Healthy', tone: 'green' as UiTone },
  { name: 'Keycloak', detail: 'OIDC', status: 'Healthy', tone: 'green' as UiTone },
  { name: 'Verification workers', detail: '2 instances', status: 'Degraded', tone: 'amber' as UiTone },
] as const;

export const PROFILE = {
  name: 'Ameen M.',
  initials: 'AM',
  role: 'Developer',
  email: 'ameen@example.com',
  bio: 'Builder focused on APIs and distributed systems.',
  rank: 12,
  reputation: 842,
  wins: 3,
  evaluations: 26,
  skills: [
    { label: 'Backend', value: 88, tone: 'violet' as const },
    { label: 'Frontend', value: 74, tone: 'pink' as const },
  ],
  badges: [
    { label: 'First Win', meta: 'Dec 2025', locked: false },
    { label: '10 Submissions', meta: 'Nov 2025', locked: false },
    { label: 'Team Player', meta: 'Oct 2025', locked: false },
    { label: 'Locked', meta: '30 evaluations', locked: true },
  ],
  history: [
    { challenge: 'AI for Tomorrow', detail: '3rd place', prize: '€750', highlight: true },
    { challenge: 'CLI Metrics Jam', detail: 'Participant', prize: '—', highlight: false },
  ],
  ranking: [
    { rank: 1, name: 'Lea Amrani', skill: 'Backend', score: '94.8' },
    { rank: 2, name: 'Sami Kader', skill: 'ML', score: '91.2' },
    { rank: 12, name: 'Ameen M.', skill: 'Backend', score: '84.2' },
  ],
} as const;

export const CHALLENGE_EDITOR_TAGS = ['api', 'python', 'ml', 'a11y', 'react', 'go', 'typescript', 'sql'] as const;
