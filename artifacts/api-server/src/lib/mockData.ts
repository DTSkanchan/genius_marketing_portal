// Prototype-phase mock data matching the shapes Genius Admin exposes (PRD §8).
// Swappable for the real Admin API later without payload changes.

export const packages = [
  {
    id: "pkg-starter",
    name: "Starter",
    tier: "starter",
    prices: { monthly: 49, quarterly: 45, annual: 39 },
    modules: ["Core HR", "Attendance"],
    employeeLimits: "Up to 50 employees",
    trialDays: 7,
    supportLevel: "Email support",
    isPubliclyListed: true,
    publicDescription:
      "Everything a growing team needs to digitise HR records and attendance — up and running in a day.",
    comparisonHighlights: [
      "Employee database & self-service",
      "Biometric & mobile attendance",
      "Leave management",
    ],
    marketingBadges: ["Best for small teams"],
  },
  {
    id: "pkg-growth",
    name: "Growth",
    tier: "growth",
    prices: { monthly: 89, quarterly: 82, annual: 72 },
    modules: ["Core HR", "Attendance", "Payroll", "Compliance"],
    employeeLimits: "Up to 250 employees",
    trialDays: 14,
    supportLevel: "Priority email & chat",
    isPubliclyListed: true,
    publicDescription:
      "Full payroll with statutory compliance built in — PF, ESI, PT and TDS handled automatically every cycle.",
    comparisonHighlights: [
      "Everything in Starter",
      "One-click payroll with payslips",
      "PF / ESI / PT / TDS compliance",
      "GST-ready invoicing exports",
    ],
    marketingBadges: ["Most popular"],
  },
  {
    id: "pkg-enterprise-pro",
    name: "Enterprise Pro",
    tier: "enterprise",
    prices: { monthly: 149, quarterly: 138, annual: 119 },
    modules: [
      "Core HR",
      "Attendance",
      "Payroll",
      "Compliance",
      "Performance",
    ],
    employeeLimits: "Up to 1000 employees",
    trialDays: 30,
    supportLevel: "Dedicated account manager",
    isPubliclyListed: true,
    publicDescription:
      "The complete GeniusPayHR suite with performance management, advanced analytics exports and dedicated support.",
    comparisonHighlights: [
      "Everything in Growth",
      "OKRs, reviews & 9-box grid",
      "Multi-entity & multi-state payroll",
      "SLA-backed dedicated support",
    ],
    marketingBadges: ["Full suite"],
  },
  {
    id: "pkg-custom",
    name: "Custom Enterprise",
    tier: "custom",
    prices: { monthly: 0, quarterly: 0, annual: 0 },
    modules: [
      "Core HR",
      "Attendance",
      "Payroll",
      "Compliance",
      "Performance",
    ],
    employeeLimits: "1000+ employees",
    trialDays: 30,
    supportLevel: "White-glove onboarding",
    isPubliclyListed: true,
    publicDescription:
      "Tailored pricing, custom integrations and white-glove onboarding for large and multi-entity organisations.",
    comparisonHighlights: [
      "Everything in Enterprise Pro",
      "Custom integrations & SSO",
      "On-site implementation",
    ],
    marketingBadges: ["Talk to sales"],
  },
];

export const modules = [
  {
    id: "core-hr",
    name: "Core HR",
    tagline: "One source of truth for your people data",
    description:
      "Centralise employee records, documents, org charts and lifecycle workflows — onboarding to exit — with employee self-service that removes HR busywork.",
    features: [
      { title: "Employee database", description: "Complete digital records with documents, history and custom fields." },
      { title: "Self-service portal", description: "Employees update details, download payslips and raise requests themselves." },
      { title: "Onboarding & exit workflows", description: "Checklist-driven joining and separation with automatic task routing." },
      { title: "Org chart & directory", description: "Live reporting structures and a searchable company directory." },
    ],
    personas: ["hr"],
    isUsp: false,
  },
  {
    id: "payroll",
    name: "Payroll",
    tagline: "Error-free payroll in one click",
    description:
      "Run payroll for any pay structure in minutes — salary components, arrears, loans, reimbursements, full-and-final settlements — with payslips delivered automatically.",
    features: [
      { title: "One-click payroll run", description: "Attendance, leave and salary revisions flow straight into the run." },
      { title: "Flexible salary structures", description: "CTC templates, variable pay, arrears and reimbursements." },
      { title: "Loans & advances", description: "EMI schedules auto-deducted with full audit trails." },
      { title: "Full & final settlement", description: "Exit settlements computed with gratuity and leave encashment." },
    ],
    personas: ["hr", "cfo"],
    isUsp: false,
  },
  {
    id: "attendance",
    name: "Attendance",
    tagline: "Every shift, every site, captured",
    description:
      "Biometric, mobile GPS and web check-ins with shift rosters, overtime and leave policies that feed payroll automatically.",
    features: [
      { title: "Multi-mode capture", description: "Biometric devices, geo-fenced mobile punch and web clock-in." },
      { title: "Shift & roster management", description: "Rotating shifts, week-offs and holiday calendars by location." },
      { title: "Leave management", description: "Configurable leave types, accruals, carry-forward and approvals." },
      { title: "Overtime & late rules", description: "Policy-driven OT computation flowing straight to payroll." },
    ],
    personas: ["hr", "cfo"],
    isUsp: false,
  },
  {
    id: "compliance",
    name: "Compliance",
    tagline: "Statutory compliance on autopilot",
    description:
      "GeniusPayHR's signature strength — PF, ESI, Professional Tax, TDS, LWF and gratuity computed correctly every cycle, with challan-ready reports and audit trails that keep CFOs and auditors calm.",
    features: [
      { title: "PF / ESI / PT / LWF", description: "Auto-computed contributions with state-wise PT slabs and challan outputs." },
      { title: "TDS & Form 16", description: "Investment declarations, monthly TDS and year-end Form 16 generation." },
      { title: "Compliance calendar", description: "Due-date reminders so no filing deadline is ever missed." },
      { title: "Audit-ready reports", description: "Registers and statutory reports exportable for inspections." },
    ],
    personas: ["hr", "cfo", "compliance-officer"],
    isUsp: true,
  },
  {
    id: "performance",
    name: "Performance",
    tagline: "Goals, reviews and growth in one place",
    description:
      "OKRs and KPIs, continuous feedback, review cycles and 9-box talent mapping — connect individual performance to business outcomes.",
    features: [
      { title: "OKRs & KPIs", description: "Cascading goals with progress tracking and check-ins." },
      { title: "Review cycles", description: "Configurable appraisal cycles with 360° feedback." },
      { title: "9-box grid", description: "Talent mapping for promotion and succession planning." },
      { title: "Increment planning", description: "Performance-linked increment worksheets for HR and finance." },
    ],
    personas: ["hr", "cfo"],
    isUsp: false,
  },
];

function upcomingSlot(daysFromNow: number, hour: number): { start: string; end: string } {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(hour, 0, 0, 0);
  const end = new Date(d);
  end.setMinutes(45);
  return { start: d.toISOString(), end: end.toISOString() };
}

export function demoAvailability() {
  return [
    {
      bdOwnerId: "bd-anirban",
      availableSlots: [
        upcomingSlot(1, 10),
        upcomingSlot(1, 15),
        upcomingSlot(2, 11),
        upcomingSlot(3, 14),
        upcomingSlot(4, 10),
      ],
    },
    {
      bdOwnerId: "bd-priya",
      availableSlots: [
        upcomingSlot(1, 12),
        upcomingSlot(2, 16),
        upcomingSlot(3, 10),
        upcomingSlot(4, 15),
        upcomingSlot(5, 11),
      ],
    },
  ];
}

export const coupons: Record<string, number> = {
  WELCOME10: 10,
  GENIUS20: 20,
  ANNUAL15: 15,
};
