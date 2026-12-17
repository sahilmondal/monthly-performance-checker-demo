/**
 * Crystal People (Lite) — idempotent seed.
 * Run: bun run db:seed
 *
 * Creates 1 manager (Priya Sharma) + 20 employees across 5 departments and
 * 94 reviews: 2026-08..2026-11 for all 20 employees (80) plus 2026-12 for
 * 14 employees, leaving 6 pending so the manager workspace opens at 14/20.
 *
 * NOTE: this script creates its own postgres client instead of importing
 * db/index.ts — that module carries `import "server-only"`, which breaks
 * under plain `bun run` outside the Next.js server runtime.
 */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { reviews, users } from "./schema";

const PASSCODE = "crystal2026";

const client = postgres(process.env.DATABASE_URL!, { prepare: false, max: 5 });
const db = drizzle(client, { schema: { users, reviews } });

function initials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function emailFor(name: string): string {
  return `${name.toLowerCase().replace(/\s+/g, ".")}@crystalgroup.in`;
}

type EmployeeSeed = {
  code: string;
  name: string;
  department: string;
  jobTitle: string;
  joinedAt: string;
  /** month -> [outputQuality, attendance, teamwork]; missing month = pending */
  scores: Record<string, [number, number, number]>;
  comments: Record<string, string>;
};

const MANAGER = {
  code: "CG-MGR-01",
  name: "Priya Sharma",
  email: "priya.sharma@crystalgroup.in",
  department: "Cold Chain Ops",
  jobTitle: "Operations Manager",
  joinedAt: "2024-02-12T09:00:00.000Z",
};

const EMPLOYEES: EmployeeSeed[] = [
  {
    code: "CG-001",
    name: "Arjun Mehta",
    department: "Cold Chain Ops",
    jobTitle: "Senior Cold Chain Associate",
    joinedAt: "2024-06-03T09:00:00.000Z",
    scores: {
      "2026-08": [5, 5, 5],
      "2026-09": [5, 5, 4],
      "2026-10": [5, 5, 5],
      "2026-11": [5, 5, 5],
      "2026-12": [5, 5, 5],
    },
    comments: {
      "2026-08": "Flawless month — cold-room temperature logs were complete for all 31 days and Arjun covered two emergency pallet transfers without breaking the cold chain.",
      "2026-09": "Another strong month. Calibration checks were done ahead of schedule and Arjun mentored a new joiner on dock procedures. Teamwork dipped slightly only because he was pulled into backfill shifts.",
      "2026-10": "Exceptional reliability. Arjun caught a refrigeration drift during the night load and escalated it before any stock was at risk — exactly the ownership we need.",
      "2026-11": "Consistently our benchmark associate. Zero missed scans, zero temperature excursions, and the team naturally looks to Arjun during peak dispatch.",
      "2026-12": "Perfect month across every dimension. Arjun set the standard for the December peak, including covering the Christmas Eve roster gap for the team.",
    },
  },
  {
    code: "CG-002",
    name: "Kavya Nair",
    department: "Cold Chain Ops",
    jobTitle: "Cold Chain Associate",
    joinedAt: "2025-01-20T09:00:00.000Z",
    scores: {
      "2026-08": [3, 3, 3],
      "2026-09": [3, 4, 3],
      "2026-10": [4, 4, 4],
      "2026-11": [4, 4, 4],
      "2026-12": [4, 5, 4],
    },
    comments: {
      "2026-08": "Solid start but a few documentation gaps in the temperature logs and she needed reminders on handover notes. Potential is clear — needs tighter recording discipline.",
      "2026-09": "Getting there. Attendance improved and dock checks were on time, but output quality still suffers from rushed labelling. Slow down slightly on the last 10% of each task.",
      "2026-10": "Noticeable improvement. Kavya's logs have been complete for three straight weeks and she independently flagged a mislabelled consignment before dispatch.",
      "2026-11": "Steady, dependable month. Output quality is now consistently 4-level and her handover notes are the clearest on the morning shift.",
      "2026-12": "Strong finish to the year — perfect attendance in December and her stock rotation checks caught two near-expiry pallets. Keep building on this trajectory.",
    },
  },
  {
    code: "CG-003",
    name: "Rohan Kulkarni",
    department: "Cold Chain Ops",
    jobTitle: "Dock Operations Lead",
    joinedAt: "2024-09-16T09:00:00.000Z",
    scores: {
      "2026-08": [4, 4, 4],
      "2026-09": [4, 4, 4],
      "2026-10": [4, 3, 4],
      "2026-11": [4, 2, 4],
      "2026-12": [3, 2, 4],
    },
    comments: {
      "2026-08": "Reliable lead this month — dock turnaround stayed well inside SLA and Rohan's crew briefings were crisp and well organised.",
      "2026-09": "Another dependable month. Load sequencing was excellent during the festival rush and the team responded well to his direction.",
      "2026-10": "Work quality held up, but Rohan was late to the morning dock check twice and left early once without cover. Attendance needs attention before it affects the crew.",
      "2026-11": "Attendance is now a serious concern — three late arrivals and one unplanned absence disrupted the morning dock check both times. The work itself is still 4-level when he is present.",
      "2026-12": "Output slipped this month alongside continued late arrivals. Rohan remains capable and well liked, but punctuality must be fixed in January — we will review weekly until it stabilises.",
    },
  },
  {
    code: "CG-004",
    name: "Sneha Patel",
    department: "Cold Chain Ops",
    jobTitle: "Cold Chain Associate",
    joinedAt: "2025-03-10T09:00:00.000Z",
    scores: {
      "2026-08": [4, 5, 4],
      "2026-09": [4, 5, 4],
      "2026-10": [5, 5, 4],
      "2026-11": [4, 5, 5],
      "2026-12": [5, 5, 4],
    },
    comments: {
      "2026-08": "Dependable and precise. Sneha's pallet audits were error-free and she is always first to volunteer for temperature checks.",
      "2026-09": "Consistent performer. Labelling accuracy improved again and her calm handling of the freezer breakdown helped keep the shift on track.",
      "2026-10": "Outstanding output quality this month — Sneha redesigned her stock-check sequence and cut her own error rate to near zero.",
      "2026-11": "Sneha stepped up as the informal lead on the evening shift, coordinating breaks and keeping new joiners productive. Strong teamwork month.",
      "2026-12": "Excellent December. Perfect attendance through the peak and her cold-room discipline is a model for newer associates.",
    },
  },
  {
    code: "CG-005",
    name: "Vikram Singh",
    department: "Fleet & Dispatch",
    jobTitle: "Fleet Coordinator",
    joinedAt: "2024-04-08T09:00:00.000Z",
    scores: {
      "2026-08": [3, 4, 3],
      "2026-09": [4, 4, 3],
      "2026-10": [3, 4, 4],
      "2026-11": [4, 4, 3],
      "2026-12": [4, 4, 4],
    },
    comments: {
      "2026-08": "Adequate month. Route plans were complete but two vehicles left with incomplete pre-trip checks. Needs a more careful closing routine.",
      "2026-09": "Better. Vikram's dispatch sequencing cut waiting time at the gate and his paperwork was up to date all month.",
      "2026-10": "Good teamwork month — Vikram covered Deepak's route handover and re-planned two delayed loads without missing a delivery window.",
      "2026-11": "Output improved, though his coordination notes to drivers still lag behind the actual plan changes. Write it down when you change it.",
      "2026-12": "Balanced month across all three areas. December peak dispatch ran smoothly under Vikram's coordination with no missed windows.",
    },
  },
  {
    code: "CG-006",
    name: "Neha Verma",
    department: "Fleet & Dispatch",
    jobTitle: "Dispatch Executive",
    joinedAt: "2025-05-19T09:00:00.000Z",
    scores: {
      "2026-08": [3, 4, 3],
      "2026-09": [4, 4, 4],
      "2026-10": [4, 5, 4],
      "2026-11": [5, 5, 4],
      "2026-12": [5, 5, 5],
    },
    comments: {
      "2026-08": "Promising start. Neha handled dispatch calls well but missed two route updates, which left drivers with outdated instructions.",
      "2026-09": "Clear progress. Her route sheets were accurate all month and she started proactively confirming driver ETAs.",
      "2026-10": "Strong month — perfect attendance and Neha's re-routing during the highway closure saved three delivery windows.",
      "2026-11": "Standout month for output quality. Neha rebuilt the morning dispatch board and drivers reported the clearest instructions in months.",
      "2026-12": "Exceptional December. Neha ran peak dispatch flawlessly and was the first to help teammates re-plan loads when vehicles were delayed.",
    },
  },
  {
    code: "CG-007",
    name: "Imran Khan",
    department: "Fleet & Dispatch",
    jobTitle: "Route Planner",
    joinedAt: "2024-11-25T09:00:00.000Z",
    scores: {
      "2026-08": [4, 3, 4],
      "2026-09": [3, 3, 3],
      "2026-10": [4, 4, 3],
      "2026-11": [3, 3, 4],
    },
    comments: {
      "2026-08": "Planning quality is good when Imran is focused, but two late starts compressed his planning window and hurt the first dispatch wave.",
      "2026-09": "Uneven month. Routes were late to the board twice and attendance slipped. Imran needs a firmer start-of-day routine.",
      "2026-10": "Better. Full planning done by 07:30 most days and the fuel-optimised routes saved noticeable distance this month.",
      "2026-11": "Helpful with teammates and quick to re-plan, but output quality dipped — two routes went out with stale customer windows that had to be redone.",
    },
  },
  {
    code: "CG-008",
    name: "Deepak Joshi",
    department: "Fleet & Dispatch",
    jobTitle: "Fleet Associate",
    joinedAt: "2025-07-07T09:00:00.000Z",
    scores: {
      "2026-08": [3, 2, 3],
      "2026-09": [3, 3, 3],
      "2026-10": [2, 3, 3],
      "2026-11": [3, 2, 3],
      "2026-12": [3, 3, 3],
    },
    comments: {
      "2026-08": "Below par month. Deepak missed two shifts and vehicle wash/downtime logs were incomplete. He needs to communicate absences earlier.",
      "2026-09": "Slight improvement in attendance, but pre-trip checks are still rushed — one tyre issue was caught by the driver instead of Deepak.",
      "2026-10": "Output quality dropped this month with repeated paperwork errors on vehicle handovers. Slow down and use the checklist every time.",
      "2026-11": "Attendance dipped again with unplanned leave. When present, Deepak is willing and helpful, but reliability is the gap to close.",
      "2026-12": "A steadier month — no missed shifts and paperwork was complete. This is the baseline Deepak must now build consistency on.",
    },
  },
  {
    code: "CG-009",
    name: "Ananya Iyer",
    department: "Quality & Compliance",
    jobTitle: "Quality Assurance Lead",
    joinedAt: "2024-03-04T09:00:00.000Z",
    scores: {
      "2026-08": [5, 5, 5],
      "2026-09": [5, 5, 5],
      "2026-10": [5, 4, 5],
      "2026-11": [5, 5, 5],
      "2026-12": [5, 5, 5],
    },
    comments: {
      "2026-08": "Outstanding. Ananya's audit reports are the department benchmark — thorough, clearly evidenced, and delivered early every cycle.",
      "2026-09": "Ananya led the supplier audit preparation and her sampling plan caught a labelling non-conformance before inspection day.",
      "2026-10": "Excellent work throughout. One late arrival for a training session is the only blemish in an otherwise flawless month.",
      "2026-11": "Ananya raised the whole team's documentation standard — her review checklist was adopted department-wide this month.",
      "2026-12": "Perfect December. Ananya closed the year with a spotless compliance record and mentored two junior inspectors through peak-season audits.",
    },
  },
  {
    code: "CG-010",
    name: "Siddharth Rao",
    department: "Quality & Compliance",
    jobTitle: "Compliance Officer",
    joinedAt: "2024-08-26T09:00:00.000Z",
    scores: {
      "2026-08": [4, 4, 4],
      "2026-09": [4, 5, 4],
      "2026-10": [4, 4, 4],
      "2026-11": [5, 4, 4],
      "2026-12": [4, 4, 5],
    },
    comments: {
      "2026-08": "Dependable month. Siddharth kept the compliance calendar on track and his regulatory filings were complete and on time.",
      "2026-09": "Strong attendance and output. His document-control fixes removed the duplicate-version risk we had in August.",
      "2026-10": "Steady, careful work. Siddharth's evidence packs for the internal audit needed no rework — a first for the team.",
      "2026-11": "Best output month yet — Siddharth anticipated the auditor's questions and pre-built the evidence index himself.",
      "2026-12": "Siddharth closed the year strongly, coordinating the December mock audit and helping Ananya's team clear corrective actions.",
    },
  },
  {
    code: "CG-011",
    name: "Meera Krishnan",
    department: "Quality & Compliance",
    jobTitle: "QA Inspector",
    joinedAt: "2025-02-17T09:00:00.000Z",
    scores: {
      "2026-08": [4, 4, 3],
      "2026-09": [4, 4, 4],
      "2026-10": [3, 4, 2],
      "2026-11": [4, 5, 4],
    },
    comments: {
      "2026-08": "Good inspection work, though Meera worked too independently — shift colleagues were not always briefed on her findings.",
      "2026-09": "Improved collaboration. Her inspection summaries are now shared with the shift at handover, not filed silently.",
      "2026-10": "A difficult month. Meera clashed with the Warehouse team over a held pallet and stopped sharing early warnings. We had a direct conversation — the skill is there, the teamwork needs repair.",
      "2026-11": "Real recovery. Meera rebuilt the Warehouse relationship, joined the joint stock review, and her inspection quality returned to 4-level across the board.",
    },
  },
  {
    code: "CG-012",
    name: "Tarun Bansal",
    department: "Quality & Compliance",
    jobTitle: "Quality Analyst",
    joinedAt: "2025-06-09T09:00:00.000Z",
    scores: {
      "2026-08": [2, 3, 3],
      "2026-09": [3, 3, 3],
      "2026-10": [3, 4, 3],
      "2026-11": [3, 4, 4],
    },
    comments: {
      "2026-08": "Slow start. Tarun's trend analyses contained basic chart errors and needed rework twice. Needs more careful checking before submission.",
      "2026-09": "Some improvement — analyses were accurate, though still delivered a day late twice this month.",
      "2026-10": "Steadier. Attendance improved and Tarun's temperature-trend report was genuinely useful to Refrigeration Engineering.",
      "2026-11": "Continued progress. Tarun voluntarily joined the calibration-check rota and his data packs are now reliably on time.",
    },
  },
  {
    code: "CG-013",
    name: "Karthik Subramanian",
    department: "Refrigeration Eng",
    jobTitle: "Refrigeration Engineer",
    joinedAt: "2024-05-13T09:00:00.000Z",
    scores: {
      "2026-08": [4, 5, 4],
      "2026-09": [5, 4, 4],
      "2026-10": [4, 5, 5],
      "2026-11": [5, 5, 4],
      "2026-12": [5, 5, 5],
    },
    comments: {
      "2026-08": "Strong technical work. Karthik's compressor overhaul completed two days early and the unit ran within spec all month.",
      "2026-09": "Excellent diagnostics — Karthik traced an intermittent temperature alarm to a sensor mount issue that had defeated two earlier visits.",
      "2026-10": "Karthik led the preventive-maintenance weekend and briefed the whole crew clearly. Teamwork and output both at their best.",
      "2026-11": "Top-tier month. The energy retrofit Karthik proposed is already showing reduced compressor cycling on the main plant.",
      "2026-12": "Outstanding December. Karthik kept both plants running through peak load with zero temperature excursions — the department's anchor engineer.",
    },
  },
  {
    code: "CG-014",
    name: "Pooja Deshmukh",
    department: "Refrigeration Eng",
    jobTitle: "Maintenance Engineer",
    joinedAt: "2024-10-07T09:00:00.000Z",
    scores: {
      "2026-08": [4, 4, 4],
      "2026-09": [4, 4, 5],
      "2026-10": [3, 4, 4],
      "2026-11": [3, 3, 4],
      "2026-12": [2, 3, 4],
    },
    comments: {
      "2026-08": "Reliable month — scheduled maintenance completed on time and Pooja's job cards were complete and well documented.",
      "2026-09": "Pooja was the team's glue this month, coordinating the contractor visit and keeping everyone informed. Strong teamwork.",
      "2026-10": "Output quality slipped — two jobs needed rework because torque checks were skipped under time pressure. Use the checklist even when busy.",
      "2026-11": "Attendance and output both dipped. Pooja has been dealing with a family matter; we agreed a support plan, but reliability needs to return in December.",
      "2026-12": "Still below her usual standard — a refrigerant-handling error during a service required supervisor intervention. Pooja remains helpful and well liked, but technical precision must return in January.",
    },
  },
  {
    code: "CG-015",
    name: "Aditya Sen",
    department: "Refrigeration Eng",
    jobTitle: "Service Technician",
    joinedAt: "2025-04-21T09:00:00.000Z",
    scores: {
      "2026-08": [3, 3, 4],
      "2026-09": [3, 4, 3],
      "2026-10": [4, 3, 4],
      "2026-11": [3, 4, 3],
    },
    comments: {
      "2026-08": "Capable hands but inconsistent. Aditya's callouts were completed, though follow-up documentation lagged several days.",
      "2026-09": "Attendance improved, but Aditya needs to close the loop on jobs — parts ordered were not always chased.",
      "2026-10": "Best month so far. Aditya resolved the Dock 3 door-seal issue and his notes finally matched his workmanship.",
      "2026-11": "Mixed month again — good fieldwork, but two job reports were still incomplete at month-end. Documentation is the habit to fix.",
    },
  },
  {
    code: "CG-016",
    name: "Nikhil Kapoor",
    department: "Refrigeration Eng",
    jobTitle: "Refrigeration Technician",
    joinedAt: "2025-08-18T09:00:00.000Z",
    scores: {
      "2026-08": [3, 2, 3],
      "2026-09": [3, 3, 3],
      "2026-10": [2, 2, 3],
      "2026-11": [3, 2, 3],
      "2026-12": [2, 2, 3],
    },
    comments: {
      "2026-08": "Attendance is the concern — two unplanned absences left the service roster short. Nikhil's technical work when present is adequate.",
      "2026-09": "No absences this month, which helped the roster, but output quality stayed at 3 — jobs take longer than standard estimates.",
      "2026-10": "A poor month. Two callouts were left unresolved over the weekend and both absences were again unplanned. Formal warning issued.",
      "2026-11": "Slightly better output, but attendance slipped again with a late arrival that missed a scheduled client service. Reliability remains the issue.",
      "2026-12": "Below standard across output and attendance. Nikhil is cooperative and the team supports him, but January needs a concrete improvement plan with weekly check-ins.",
    },
  },
  {
    code: "CG-017",
    name: "Divya Menon",
    department: "Warehouse & Inventory",
    jobTitle: "Inventory Manager",
    joinedAt: "2024-01-15T09:00:00.000Z",
    scores: {
      "2026-08": [5, 4, 5],
      "2026-09": [4, 5, 5],
      "2026-10": [5, 5, 4],
      "2026-11": [5, 4, 5],
      "2026-12": [5, 5, 5],
    },
    comments: {
      "2026-08": "Divya rebuilt the ABC classification and pick accuracy jumped immediately. Her stocktake variance was the lowest in the department.",
      "2026-09": "Excellent leadership month — Divya's rotation plan eliminated waste from slow-moving lines and her team briefings are models of clarity.",
      "2026-10": "Outstanding output quality. Divya caught a systematic scanning error that had inflated phantom stock for six weeks.",
      "2026-11": "Divya continues to raise the bar. Her December peak plan was approved without changes — rare for this warehouse.",
      "2026-12": "Perfect December. Divya ran peak-season inventory flawlessly, including the year-end count, with near-zero variance.",
    },
  },
  {
    code: "CG-018",
    name: "Rajesh Tiwari",
    department: "Warehouse & Inventory",
    jobTitle: "Warehouse Associate",
    joinedAt: "2025-03-24T09:00:00.000Z",
    scores: {
      "2026-08": [2, 3, 2],
      "2026-09": [3, 3, 3],
      "2026-10": [3, 4, 3],
      "2026-11": [4, 4, 3],
      "2026-12": [4, 4, 4],
    },
    comments: {
      "2026-08": "Difficult first month in the seed period — frequent picking errors and Rajesh often worked alone instead of coordinating with the team on bulk picks.",
      "2026-09": "Improving. Error rate halved after Divya paired Rajesh with an experienced picker for two weeks.",
      "2026-10": "Steady progress. Attendance is now reliable and Rajesh's pick accuracy is inside tolerance most weeks.",
      "2026-11": "Good month — Rajesh handled the Diwali surge picks accurately and started helping train the newest associate.",
      "2026-12": "Rajesh finished the year as a dependable 4-level performer. The improvement arc from August is exactly what check-ins are for.",
    },
  },
  {
    code: "CG-019",
    name: "Shruti Bose",
    department: "Warehouse & Inventory",
    jobTitle: "Inventory Analyst",
    joinedAt: "2024-12-02T09:00:00.000Z",
    scores: {
      "2026-08": [4, 4, 4],
      "2026-09": [4, 4, 4],
      "2026-10": [4, 5, 4],
      "2026-11": [4, 4, 5],
    },
    comments: {
      "2026-08": "Solid analytical work. Shruti's demand forecast kept safety stock right through the month-end surge.",
      "2026-09": "Consistent performer. Reorder points were accurate and Shruti flagged two slow-mover risks early.",
      "2026-10": "Strong month — perfect attendance and Shruti's variance analysis helped Divya clear the phantom-stock issue.",
      "2026-11": "Shruti led the stocktake data pack and her reconciliation was the cleanest we have produced. Teamwork recognised too.",
    },
  },
  {
    code: "CG-020",
    name: "Manish Gupta",
    department: "Warehouse & Inventory",
    jobTitle: "Warehouse Lead",
    joinedAt: "2024-07-29T09:00:00.000Z",
    scores: {
      "2026-08": [4, 3, 4],
      "2026-09": [4, 4, 3],
      "2026-10": [3, 3, 4],
      "2026-11": [4, 3, 3],
    },
    comments: {
      "2026-08": "Capable lead, but an unplanned absence during the month-end count put pressure on the whole team. Reliability needs tightening.",
      "2026-09": "Better attendance. Manish's shift plans were clear, though handover notes to the night team were sometimes thin.",
      "2026-10": "Output quality dipped — slotting changes were made without updating the system, causing two mis-picks. Technology first, shortcuts never.",
      "2026-11": "Mixed month. Manish supported the team well during the rush, but attendance slipped again with a late start on stocktake day.",
    },
  },
];

function overallOf([o, a, t]: [number, number, number]): string {
  return ((o + a + t) / 3).toFixed(2);
}

function reviewTimestamp(month: string): Date {
  // Reviews are recorded near month-end (28th) so timelines read naturally.
  return new Date(`${month}-28T09:30:00.000Z`);
}

async function seed() {
  console.log("Seeding Crystal People (Lite)…");

  const [managerRow] = await db
    .insert(users)
    .values({
      employeeCode: MANAGER.code,
      name: MANAGER.name,
      email: MANAGER.email,
      role: "manager",
      department: MANAGER.department,
      jobTitle: MANAGER.jobTitle,
      managerId: null,
      avatarInitials: initials(MANAGER.name),
      demoPasscode: PASSCODE,
      joinedAt: new Date(MANAGER.joinedAt),
    })
    .onConflictDoUpdate({
      target: users.email,
      set: {
        employeeCode: MANAGER.code,
        name: MANAGER.name,
        role: "manager",
        department: MANAGER.department,
        jobTitle: MANAGER.jobTitle,
        avatarInitials: initials(MANAGER.name),
        demoPasscode: PASSCODE,
      },
    })
    .returning({ id: users.id });

  const managerId = managerRow.id;
  const employeeIds = new Map<string, string>();

  for (const emp of EMPLOYEES) {
    const [row] = await db
      .insert(users)
      .values({
        employeeCode: emp.code,
        name: emp.name,
        email: emailFor(emp.name),
        role: "employee",
        department: emp.department,
        jobTitle: emp.jobTitle,
        managerId,
        avatarInitials: initials(emp.name),
        demoPasscode: PASSCODE,
        joinedAt: new Date(emp.joinedAt),
      })
      .onConflictDoUpdate({
        target: users.email,
        set: {
          employeeCode: emp.code,
          name: emp.name,
          role: "employee",
          department: emp.department,
          jobTitle: emp.jobTitle,
          managerId,
          avatarInitials: initials(emp.name),
          demoPasscode: PASSCODE,
        },
      })
      .returning({ id: users.id });
    employeeIds.set(emp.code, row.id);
  }

  let reviewCount = 0;
  for (const emp of EMPLOYEES) {
    const employeeId = employeeIds.get(emp.code)!;
    for (const [month, triple] of Object.entries(emp.scores)) {
      const [o, a, t] = triple;
      const comment = emp.comments[month];
      if (!comment) throw new Error(`Missing seed comment for ${emp.code} ${month}`);
      await db
        .insert(reviews)
        .values({
          employeeId,
          managerId,
          reviewMonth: month,
          outputQuality: o,
          attendance: a,
          teamwork: t,
          overallScore: overallOf(triple),
          comment,
          aiAssisted: false,
          createdAt: reviewTimestamp(month),
          updatedAt: reviewTimestamp(month),
        })
        .onConflictDoUpdate({
          target: [reviews.employeeId, reviews.reviewMonth],
          set: {
            managerId,
            outputQuality: o,
            attendance: a,
            teamwork: t,
            overallScore: overallOf(triple),
            comment,
            updatedAt: reviewTimestamp(month),
          },
        });
      reviewCount += 1;
    }
  }

  console.log(`Seeded 1 manager + ${EMPLOYEES.length} employees, ${reviewCount} reviews.`);
  console.log(`Manager: ${MANAGER.email} / ${PASSCODE}`);
  console.log("December 2026: 14 reviewed, 6 pending (Imran, Meera, Tarun, Aditya, Shruti, Manish).");
}

seed()
  .then(async () => {
    await client.end();
    process.exit(0);
  })
  .catch(async (error) => {
    console.error("Seed failed:", error);
    await client.end().catch(() => undefined);
    process.exit(1);
  });
