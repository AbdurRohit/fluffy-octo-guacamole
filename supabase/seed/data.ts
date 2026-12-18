// Deterministic demo data: 1 manager, 20 employees, Jun-Nov 2026 fully
// reviewed, December 2026 partly reviewed. Patterns are planted on purpose so
// the AI features have real signal to find:
//   - Rohan Mehta: attendance climbs 2 -> 4 after repeated punctuality focus items
//   - Kavya Nair: teamwork slides 4 -> 2 over six months
//   - Warehouse crew: attendance dips in November (festival peak, overtime)
//   - Zoya Mirza: new joiner, reviewed from September only
//   - Abhishek Verma: early reviews are vague one-liners (what the AI check flags)
import type { LanguageCode } from "../types";

export const DEMO_MANAGER = {
  username: "meera",
  full_name: "Meera Kapoor",
  job_title: "Operations Manager, Cold Storage",
  preferred_language: "en" as LanguageCode,
  joined_on: "2021-04-01",
};

export const HISTORY_PERIODS = ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"] as const;
export const PARTIAL_PERIOD = "2026-12";

type Dim = "oq" | "att" | "tw";
type ScoreTriple = [oq: number, att: number, tw: number];

type SeedEmployee = {
  username: string;
  full_name: string;
  job_title: string;
  preferred_language: LanguageCode;
  joined_on: string;
  /** What "output" means for this role, used in generated comments. */
  metric: string;
  base: ScoreTriple;
  warehouseCrew?: boolean;
  /** First month this person can be reviewed (new joiners). */
  firstPeriod?: string;
  reviewedInDecember?: boolean;
  /** Exact scores per month (overrides baseline + noise). */
  scores?: Partial<Record<string, ScoreTriple>>;
  /** Exact comment / focus item per month. */
  comments?: Partial<Record<string, string>>;
  focus?: Partial<Record<string, string | null>>;
};

export const SEED_EMPLOYEES: SeedEmployee[] = [
  {
    username: "aarav", full_name: "Aarav Sharma", job_title: "Warehouse Associate", preferred_language: "hi",
    joined_on: "2023-02-13", metric: "pick accuracy", base: [4, 4, 4], warehouseCrew: true, reviewedInDecember: true,
  },
  {
    username: "priya", full_name: "Priya Iyer", job_title: "QA Inspector", preferred_language: "ta",
    joined_on: "2022-07-04", metric: "inspection reports", base: [5, 5, 5], reviewedInDecember: true,
    scores: { "2026-08": [4, 5, 5] },
  },
  {
    username: "rohan", full_name: "Rohan Mehta", job_title: "Reefer Truck Driver", preferred_language: "mr",
    joined_on: "2024-01-08", metric: "temperature logs and delivery paperwork", base: [4, 2, 4],
    scores: {
      "2026-06": [4, 2, 4], "2026-07": [4, 2, 4], "2026-08": [4, 3, 4],
      "2026-09": [4, 3, 4], "2026-10": [4, 4, 4], "2026-11": [4, 4, 5],
    },
    comments: {
      "2026-06": "Rohan's temperature logs and delivery paperwork were accurate on every run. Attendance is the main concern: he reported late for 5 morning dispatches, and two reefer loads left after their slot, which pushed back customer deliveries. He is easy to work with and helps the loading crew when he is on time.",
      "2026-07": "Logs and paperwork remain accurate and complete. Punctuality has not improved yet: 4 late reports this month, including the 6 AM pharma run on 14 July. We discussed the impact on the cold chain window. Good cooperation with dispatch once on site.",
      "2026-08": "Clear progress on punctuality: only 2 late reports this month, down from 4 in July, and none on early pharma runs. Paperwork quality stayed high. He also covered a colleague's route at short notice.",
      "2026-09": "Rohan kept the improvement going with 2 late starts, both under 10 minutes and both informed in advance. Delivery documentation was complete for all runs. Works well with the loading crew.",
      "2026-10": "Good month. Only one late report, and it was informed the night before. All temperature logs were within range and fully documented. He shared a useful route shortcut with the newer drivers.",
      "2026-11": "Strong month during the festival peak: on time for every dispatch except one road-closure delay, and he volunteered for two extra runs. Paperwork was flawless. He helped train Zoya on reefer handover checks, which the team appreciated.",
    },
    focus: {
      "2026-06": "Report for every dispatch at least 15 minutes before the slot time.",
      "2026-07": "Report for every dispatch at least 15 minutes before the slot time; set a second alarm for early pharma runs.",
      "2026-08": "Keep late reports to 1 or fewer next month.",
      "2026-09": "Keep late reports to 1 or fewer next month, and inform dispatch the night before if a delay is likely.",
      "2026-10": "Hold this punctuality through the November peak season.",
      "2026-11": "Mentor one newer driver on reefer handover checks in December.",
    },
  },
  {
    username: "kavya", full_name: "Kavya Nair", job_title: "Dispatch Coordinator", preferred_language: "en",
    joined_on: "2022-11-21", metric: "route planning and dispatch schedules", base: [5, 5, 4],
    scores: {
      "2026-06": [5, 5, 4], "2026-07": [5, 5, 4], "2026-08": [4, 5, 4],
      "2026-09": [5, 5, 3], "2026-10": [4, 5, 3], "2026-11": [4, 5, 2],
    },
    comments: {
      "2026-06": "Kavya's dispatch schedules were accurate and on time all month, and she re-planned routes quickly when a reefer truck broke down. Perfect attendance. She communicates well with drivers, though handovers to the evening coordinator could be more detailed.",
      "2026-07": "Excellent route planning again; fuel cost per route dropped after her new clustering of city deliveries. Attendance perfect. Evening handover notes are still brief at times.",
      "2026-08": "Good planning overall, with two schedule errors caught by the evening shift. Attendance perfect. Generally cooperative with the team.",
      "2026-09": "Strong planning work. However, on three occasions route changes were not shared with drivers before they left the yard, and the evening coordinator had to chase details for open orders. Attendance perfect.",
      "2026-10": "Planning quality slipped slightly during the pre-festival ramp-up. Communication is becoming a concern: drivers reported finding out about route changes from customers, and she declined to join the shared handover huddle twice.",
      "2026-11": "Dispatch output held up under peak volume, which is a credit to her. Teamwork was the weak point this month: several route changes were not communicated to drivers, a conflict with the evening coordinator over handovers was escalated, and she skipped most team huddles. We need to address this together.",
    },
    focus: {
      "2026-06": "Use the handover template for every evening shift change.",
      "2026-07": "Use the handover template for every evening shift change.",
      "2026-08": "Double-check schedules for duplicate stops before publishing.",
      "2026-09": "Share every route change with the affected driver before departure.",
      "2026-10": "Join the daily handover huddle and share route changes before departure.",
      "2026-11": "Attend every daily huddle and confirm route changes with drivers in the shared group before departure.",
    },
  },
  {
    username: "imran", full_name: "Imran Shaikh", job_title: "Forklift Operator", preferred_language: "hi",
    joined_on: "2023-06-19", metric: "pallet moves and putaway", base: [4, 4, 4], warehouseCrew: true, reviewedInDecember: true,
  },
  {
    username: "sneha", full_name: "Sneha Patil", job_title: "Inventory Controller", preferred_language: "mr",
    joined_on: "2021-09-06", metric: "stock counts and reconciliation", base: [5, 4, 4], warehouseCrew: true, reviewedInDecember: true,
  },
  {
    username: "vikram", full_name: "Vikram Singh", job_title: "Cold Room Technician", preferred_language: "hi",
    joined_on: "2020-03-02", metric: "cold room temperature checks", base: [4, 4, 3], warehouseCrew: true,
  },
  {
    username: "ananya", full_name: "Ananya Ghosh", job_title: "Logistics Planner", preferred_language: "bn",
    joined_on: "2024-05-27", metric: "weekly capacity plans", base: [4, 5, 5], reviewedInDecember: true,
  },
  {
    username: "karthik", full_name: "Karthik Reddy", job_title: "Reefer Truck Driver", preferred_language: "te",
    joined_on: "2023-10-09", metric: "temperature logs and delivery paperwork", base: [3, 4, 4],
  },
  {
    username: "fatima", full_name: "Fatima Khan", job_title: "Warehouse Associate", preferred_language: "hi",
    joined_on: "2025-01-15", metric: "pick accuracy", base: [4, 5, 4], warehouseCrew: true,
  },
  {
    username: "deepak", full_name: "Deepak Yadav", job_title: "Loader", preferred_language: "hi",
    joined_on: "2025-03-03", metric: "loading speed and load securing", base: [3, 4, 4], warehouseCrew: true,
  },
  {
    username: "neha", full_name: "Neha Joshi", job_title: "Customer Delivery Executive", preferred_language: "en",
    joined_on: "2024-08-12", metric: "proof-of-delivery records", base: [4, 4, 5], reviewedInDecember: true,
  },
  {
    username: "suresh", full_name: "Suresh Kumar", job_title: "Maintenance Technician", preferred_language: "ta",
    joined_on: "2019-11-18", metric: "preventive maintenance jobs", base: [4, 3, 4],
  },
  {
    username: "pooja", full_name: "Pooja Desai", job_title: "Billing & Documentation Executive", preferred_language: "gu",
    joined_on: "2023-04-24", metric: "invoices and e-way bills", base: [5, 4, 4],
  },
  {
    username: "manoj", full_name: "Manoj Pillai", job_title: "Shift Supervisor", preferred_language: "en",
    joined_on: "2020-08-10", metric: "shift plans and safety checks", base: [4, 5, 5], reviewedInDecember: true,
  },
  {
    username: "ritu", full_name: "Ritu Agarwal", job_title: "Inventory Controller", preferred_language: "en",
    joined_on: "2024-02-05", metric: "stock counts and reconciliation", base: [4, 4, 4], reviewedInDecember: true,
  },
  {
    username: "abhishek", full_name: "Abhishek Verma", job_title: "Forklift Operator", preferred_language: "hi",
    joined_on: "2024-09-16", metric: "pallet moves and putaway", base: [3, 3, 3], warehouseCrew: true,
    comments: {
      "2026-06": "Good work this month, keep it up.",
      "2026-07": "Needs to improve. Attitude could be better.",
      "2026-08": "Okay month overall. Keep trying to do better.",
    },
    focus: { "2026-06": null, "2026-07": null, "2026-08": null },
  },
  {
    username: "lakshmi", full_name: "Lakshmi Menon", job_title: "QA Inspector", preferred_language: "en",
    joined_on: "2022-01-17", metric: "inspection reports", base: [5, 4, 4], reviewedInDecember: true,
  },
  {
    username: "harish", full_name: "Harish Gowda", job_title: "Reefer Truck Driver", preferred_language: "kn",
    joined_on: "2025-06-02", metric: "temperature logs and delivery paperwork", base: [4, 4, 3],
  },
  {
    username: "zoya", full_name: "Zoya Mirza", job_title: "Dispatch Coordinator", preferred_language: "en",
    joined_on: "2026-09-01", metric: "route planning and dispatch schedules", base: [3, 4, 3], firstPeriod: "2026-09",
    scores: { "2026-09": [3, 4, 3], "2026-10": [3, 4, 4], "2026-11": [4, 4, 4] },
    comments: {
      "2026-09": "A good first month for Zoya. She learned the dispatch system quickly, but two schedules needed corrections before release. Attendance was reliable. She is still building relationships with the drivers and tends to work alone.",
      "2026-10": "Schedules are more accurate now, with one correction all month. Attendance reliable. She has started joining the daily huddle and asks drivers for feedback on routes, which is a good habit.",
      "2026-11": "Zoya handled peak-season volumes well and her schedules needed no corrections. She learned reefer handover checks from Rohan and now briefs drivers on route changes before departure.",
    },
    focus: {
      "2026-09": "Have a senior coordinator review your schedules before release for the next month.",
      "2026-10": "Release schedules without needing a senior review by the end of November.",
      "2026-11": "Take ownership of the evening handover notes twice a week.",
    },
  },
];

// ---------------------------------------------------------------------------
// Generators
// ---------------------------------------------------------------------------

/** Small deterministic PRNG so every seed run produces the same data. */
function rng(seedText: string) {
  let h = 1779033703 ^ seedText.length;
  for (let i = 0; i < seedText.length; i++) {
    h = Math.imul(h ^ seedText.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (n: number) => Math.max(1, Math.min(5, n));

function pick<T>(rand: () => number, items: T[]): T {
  return items[Math.floor(rand() * items.length)]!;
}

function scoresFor(e: SeedEmployee, period: string, rand: () => number): ScoreTriple {
  const exact = e.scores?.[period];
  if (exact) return exact;
  // Mostly the baseline; occasionally one point either way.
  const jitter = () => {
    const r = rand();
    return r < 0.15 ? -1 : r > 0.88 ? 1 : 0;
  };
  const [oq, att, tw] = e.base.map((b) => clamp(b + jitter())) as ScoreTriple;
  // Festival-peak attendance dip for the warehouse crew in November.
  const attendance = e.warehouseCrew && period === "2026-11" ? clamp(e.base[1] - (rand() < 0.5 ? 1 : 2)) : att;
  return [oq, attendance, tw];
}

const OQ: Record<number, ((m: string) => string)[]> = {
  5: [
    (m) => `Output quality was excellent: ${m} were consistently accurate and needed no rework.`,
    (m) => `Outstanding work on ${m}, with zero errors found in this month's audits.`,
  ],
  4: [
    (m) => `Output quality was good; ${m} were reliable with only minor corrections.`,
    (m) => `Solid work on ${m}, with one small error that was quickly fixed.`,
  ],
  3: [
    (m) => `Output quality was mixed: ${m} met the basic standard but had a few avoidable errors.`,
    (m) => `Work on ${m} was acceptable, though accuracy dipped in the second half of the month.`,
  ],
  2: [
    (m) => `Output quality needs attention: ${m} slipped below standard several times this month.`,
    (m) => `There were repeated errors in ${m} that other team members had to correct.`,
  ],
  1: [(m) => `Output quality was a serious concern, with frequent errors in ${m}.`],
};

const ATT: Record<number, string[]> = {
  5: ["Attendance was perfect, on time for every shift.", "Never missed or delayed a shift this month."],
  4: ["Attendance was dependable, with one late start.", "Reliable attendance, with one informed leave day."],
  3: [
    "Attendance was average: two late arrivals and one unplanned leave.",
    "A few late starts this month affected the first hour of the shift.",
  ],
  2: [
    "Attendance was a problem, with several late starts that affected shift handover.",
    "Repeated late arrivals and an unplanned absence left the shift short.",
  ],
  1: ["Attendance was poor, with repeated absences that left the shift understaffed."],
};

const TW: Record<number, string[]> = {
  5: [
    "A great teammate who regularly helps others finish and shares tips with new joiners.",
    "Stepped in to help other shifts without being asked and kept everyone informed.",
  ],
  4: ["Works well with the team and communicates clearly at handovers.", "Cooperative and dependable with colleagues."],
  3: [
    "Cooperates when asked but could be more proactive in helping the team.",
    "Handovers were sometimes incomplete; more proactive communication would help.",
  ],
  2: [
    "Teamwork needs work: handovers were incomplete and colleagues had to chase updates.",
    "There was friction with the next shift over unfinished tasks.",
  ],
  1: ["Teamwork was a serious concern, with conflicts that affected the shift."],
};

const FOCUS: Record<Dim, ((m: string) => string)[]> = {
  oq: [
    (m) => `Bring errors in ${m} down to zero on next month's audit.`,
    (m) => `Double-check ${m} before end of shift and log any corrections.`,
  ],
  att: [
    () => "Be on site 10 minutes before every shift start next month.",
    () => "No unplanned leave next month; inform the supervisor 24 hours ahead if needed.",
  ],
  tw: [
    () => "Give a complete handover note at the end of every shift.",
    () => "Pair with a newer colleague for one week and help them get up to speed.",
  ],
};

function commentFor(e: SeedEmployee, period: string, s: ScoreTriple, rand: () => number): string {
  const exact = e.comments?.[period];
  if (exact) return exact;
  const parts = [pick(rand, OQ[s[0]]!)(e.metric), pick(rand, ATT[s[1]]!), pick(rand, TW[s[2]]!)];
  if (e.warehouseCrew && period === "2026-11") {
    parts.splice(2, 0, "Festival-peak volumes meant long overtime runs, and fatigue showed in late-month attendance.");
  }
  return parts.join(" ");
}

function focusFor(e: SeedEmployee, period: string, s: ScoreTriple, rand: () => number): string | null {
  if (e.focus && period in e.focus) return e.focus[period] ?? null;
  const dims: Dim[] = ["oq", "att", "tw"];
  const lowest = Math.min(...s);
  if (lowest === 5) return `Share one ${e.metric} best practice with the team at a huddle.`;
  const candidates = dims.filter((_, i) => s[i] === lowest);
  const dim = pick(rand, candidates);
  return pick(rand, FOCUS[dim])(e.metric);
}

export type SeedReview = {
  username: string;
  period: string;
  scores: ScoreTriple;
  comment: string;
  focus_item: string | null;
};

export function buildSeedReviews(): SeedReview[] {
  const out: SeedReview[] = [];
  for (const e of SEED_EMPLOYEES) {
    const periods: string[] = [...HISTORY_PERIODS];
    if (e.reviewedInDecember) periods.push(PARTIAL_PERIOD);
    for (const period of periods) {
      if (e.firstPeriod && period < e.firstPeriod) continue;
      const rand = rng(`${e.username}:${period}`);
      const scores = scoresFor(e, period, rand);
      out.push({
        username: e.username,
        period,
        scores,
        comment: commentFor(e, period, scores, rand),
        focus_item: focusFor(e, period, scores, rand),
      });
    }
  }
  return out;
}
