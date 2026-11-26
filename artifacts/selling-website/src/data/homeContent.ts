import {
  Award, BarChart3, Box, Briefcase, Building, Building2, CalendarCheck, Clock, Cloud, FileSpreadsheet, FileText,
  Globe, GraduationCap, IdCard, LayoutPanelTop, Lightbulb, MessageSquare, Newspaper, PieChart, Plane, Settings,
  ShieldCheck, Sparkles, Target, TrendingUp, Users, Video, Wallet, Zap,
  type LucideIcon,
} from 'lucide-react';

/* Content for the Home page (Genius V3 layout). Wording follows the client's V3 copy and the
   client wording rules; any change of meaning needs Genius HRTech sign-off. */

const BASE = import.meta.env.BASE_URL;

/* Single hero image constant: swapping the client-supplied photo is a one-line change. */
export const HERO_IMAGE = `${BASE}assets/hero-team.webp`;
export const HERO_MARK = `${BASE}assets/genius-v3-brand-mark.png`;
export const STORY_IMAGE = `${BASE}assets/human-india-culture.webp`;

export type Tone = 'blue' | 'green' | 'red' | 'amber' | 'purple' | 'teal' | 'orange' | 'cyan' | 'indigo' | 'sky';

export const HOME_HERO = {
  titleBefore: ['Transform', 'Your'],
  titleHighlight: ['HR', 'Operations'],
  titleAfter: ['with', 'AI-Powered', 'ERP.'],
  subtitle: 'Unify your workforce, automate complex payroll compliance, and drive performance with a platform that adapts to your growth.',
  imageAlt: 'Team reviewing HR analytics on a laptop',
  chip: 'Payroll processed',
};

/* Client logos: none approved yet. Every entry stays `pending: true` until Genius HRTech supplies a
   real logo file; pending entries are never shown in production builds. */
export type ClientLogo = { id: string; name: string | null; logoSrc: string | null; pending: boolean };
export const CLIENT_LOGOS: ClientLogo[] = Array.from({ length: 6 }, (_, i) => ({
  id: `client-${i + 1}`,
  name: null,
  logoSrc: null,
  pending: true,
}));

export const CLIENTS_TITLE = 'Powering HR for 500+ companies worldwide';

export type Kpi = { target: number; decimals?: number; prefix?: string; suffix: string; label: string; sub?: string; icon: LucideIcon; tone: Tone };
export const HOME_KPIS: Kpi[] = [
  { target: 500, suffix: '+', label: 'Companies', icon: Building2, tone: 'blue' },
  { target: 500, suffix: 'K+', label: 'Resources', sub: 'Managed', icon: Users, tone: 'red' },
  { target: 50, suffix: 'K+', label: 'Payslips', sub: 'Served', icon: Globe, tone: 'green' },
  { target: 99.9, decimals: 1, suffix: '%', label: 'Uptime', icon: Award, tone: 'amber' },
];

export const HOME_FEATURES = {
  /* "One Connected Platform" eyebrow is intentionally not rendered until the client signs it off. */
  eyebrow: null as string | null,
  titleBefore: 'Everything You Need to',
  titleHighlight: 'Manage Your Workforce',
  lead: 'A unified platform built for speed, accuracy, and employee satisfaction.',
  more: 'And many more features designed to simplify your HR operations.',
  cta: { label: 'Explore All Modules', href: '/modules' },
  cards: [
    { title: 'Recruitment', icon: Users, tone: 'blue', border: 'blue', desc: 'Attract top talent, streamline pipelines, and cut down your time-to-hire.' },
    { title: 'Employee Management', icon: IdCard, tone: 'green', border: 'green', desc: 'Centralize workforce records securely and empower teams with intuitive self-service tools.' },
    { title: 'Time & Attendance', icon: Clock, tone: 'red', border: 'red', desc: 'Eliminate manual tracking with automated shifts, geofencing, and precise attendance logs.' },
    { title: 'Leave Management', icon: FileText, tone: 'amber', border: 'yellow', desc: 'Configure custom leave policies, automate multi-level approvals, and manage holiday calendars.' },
    { title: 'Smart Payroll', icon: Wallet, tone: 'purple', border: 'blue', desc: 'Run error-free payroll cycles with one-click processing and automated salary disbursements.' },
    { title: 'Performance & Goals', icon: Target, tone: 'teal', border: 'green', desc: 'Drive continuous improvement through clear OKRs, 360-degree feedback, and appraisal cycles.' },
    { title: 'Tour and Travel', icon: Plane, tone: 'orange', border: 'yellow', desc: 'Seamlessly manage business travel requests, track expense claims, and enforce policies.' },
    { title: 'Analytics & Reports', icon: PieChart, tone: 'cyan', border: 'blue', desc: 'Unlock headcount, turnover, and compensation insights using custom reports.' },
  ] as { title: string; icon: LucideIcon; tone: Tone; border: 'blue' | 'green' | 'red' | 'yellow'; desc: string }[],
};

export const HOME_STORY = {
  title: 'Empower your workforce to do their best work',
  text: 'A unified platform built for speed, accuracy, and employee satisfaction.',
  cta: { label: 'Read our story', href: '/contact' },
  imageAlt: 'Four colleagues smiling and talking together in an office',
};

/* Module explorer. Follows the client's module wording rules (restricted Recruitment and
   Time & Attendance terms, no standalone regulatory module) and shows no numeric metrics until
   the client supplies verified figures. Screenshots are only attached to
   modules that have a matching product screen. */
export type ExplorerModule = {
  id: string;
  title: string;
  short: string;
  sub: string;
  icon: LucideIcon;
  color: string;
  grad: string;
  features: string[];
  image?: { src: string; alt: string; width: number; height: number };
};
export const EXPLORE_TITLE = { before: 'Explore Our', highlight: 'HRMS Modules' };
export const EXPLORE_MODULES: ExplorerModule[] = [
  { id: 'recruitment', title: 'Recruitment', short: 'Attract and hire the best talent efficiently', sub: 'A smarter hiring pipeline from posting to offer',
    icon: Briefcase, color: '#ef4444', grad: 'linear-gradient(135deg,#f43f3f,#dc2626)',
    features: ['Job board syndication', 'Interview scheduling', 'Offer letter generation'],
    image: { src: `${BASE}assets/module-recruitment.webp`, alt: 'Recruitment dashboard', width: 1200, height: 619 } },
  { id: 'employee', title: 'Employee', short: 'Centralized, secure workforce records', sub: 'Empower teams with intuitive self-service tools',
    icon: Users, color: '#10b981', grad: 'linear-gradient(135deg,#22c55e,#059669)',
    features: ['Centralized workforce records', 'Secure employee data', 'Intuitive self-service tools'],
    image: { src: `${BASE}assets/module-employee.webp`, alt: 'Employee management dashboard', width: 1200, height: 611 } },
  { id: 'attendance', title: 'Time and Attendance', short: 'Track attendance with precision and ease', sub: 'Accurate attendance across every location',
    icon: Clock, color: '#2563eb', grad: 'linear-gradient(135deg,#3b82f6,#1d4ed8)',
    features: ['Biometric & Geo-fencing', 'Shift & Roster Management', 'Overtime calculation'] },
  { id: 'leave', title: 'Leave', short: 'Flexible leave policies and tracking', sub: 'Simple, transparent time-off for every team',
    icon: CalendarCheck, color: '#e8890c', grad: 'linear-gradient(135deg,#f59e0b,#d97706)',
    features: ['Custom leave policies', 'Multi-level approval workflows', 'Holiday calendar', 'Accrual logic'] },
  { id: 'payroll', title: 'Payroll', short: 'Automated payroll processing with tax compliance', sub: 'Pay everyone accurately and on time, every time',
    icon: Wallet, color: '#7c3aed', grad: 'linear-gradient(135deg,#4f46e5,#c026d3 70%,#f43f5e)',
    features: ['Automated PF, ESI, PT', 'One-click pay slip generation', 'TDS calculation & Form 16', 'Bank integrations'],
    image: { src: `${BASE}assets/module-payroll.webp`, alt: 'Payroll dashboard', width: 1200, height: 606 } },
  { id: 'performance', title: 'Performance', short: 'Drive growth with continuous feedback', sub: 'Drive growth with continuous feedback',
    icon: Target, color: '#0d9488', grad: 'linear-gradient(135deg,#10b981,#2563eb)',
    features: ['OKRs & Goal setting', '360° Feedback', 'Continuous check-ins', 'Appraisal cycles'] },
  { id: 'learning', title: 'Learning and Development', short: 'Upskill your workforce effectively', sub: 'Grow skills and careers across your organization',
    icon: GraduationCap, color: '#f97316', grad: 'linear-gradient(135deg,#fb923c,#ea580c)',
    features: ['LMS Integration', 'Skill gap analysis', 'Certification tracking', 'Training budgets'] },
  { id: 'hr_admin', title: 'HR Administration', short: 'Complete employee records management', sub: 'One secure source of truth for every employee',
    icon: Settings, color: '#374151', grad: 'linear-gradient(135deg,#4b5563,#1f2937)',
    features: ['Employee self-service', 'Document management', 'Helpdesk ticketing', 'Asset tracking'] },
  { id: 'analytics', title: 'Analytics & Reports', short: 'Data-driven workforce insights', sub: 'Turn HR data into decisions that matter',
    icon: BarChart3, color: '#ff1499', grad: 'linear-gradient(135deg,#4b5563,#ff1499)',
    features: ['Headcount & Diversity', 'Turnover analytics', 'Compensation planning', 'Custom report builder'],
    image: { src: `${BASE}assets/module-reports.webp`, alt: 'Reports dashboard', width: 1200, height: 597 } },
];

export const HOME_PRICING = {
  eyebrow: 'Simple, transparent pricing',
  title: 'Choose the right plan for your team',
  moreLabel: 'Explore More Pricing',
  drawerTitle: 'More pricing options',
};

/* Client-supplied V3 copy. Claims (80% time, 60% cost, SOC 2, 50–50,000 employees) await client verification. */
export const HOME_WHY_US = {
  eyebrow: 'Why choose us',
  title: 'Built to Scale With You',
  items: [
    { title: 'AI-Powered Automation', desc: 'Eliminate manual data entry and let AI handle the heavy lifting.', icon: Zap },
    { title: 'Save 80% of HR Time', desc: 'Redirect focus from administrative tasks to strategic people initiatives.', icon: Clock },
    { title: 'Enterprise-Grade Security', desc: 'Bank-level encryption, SOC 2 compliance, and role-based access.', icon: ShieldCheck },
    { title: 'Reduce Costs by 60%', desc: 'Consolidate multiple tools into one unified platform.', icon: BarChart3 },
    { title: 'Built for Every Team Size', desc: 'From 50 to 50,000 employees, our architecture scales seamlessly.', icon: Building },
    { title: 'Real-Time Analytics', desc: 'Make data-driven decisions with instant access to workforce metrics.', icon: Globe },
  ] as { title: string; desc: string; icon: LucideIcon }[],
};

export const HOME_DIFFERENCE = {
  pill: 'Partner in success',
  lead: 'Unlike legacy systems that take months to deploy and charge for basic support, we partner in your success from day one.',
  bullets: ['Zero implementation fees', 'Dedicated account manager', 'Free data migration', 'Unlimited training sessions'],
  cta: { label: 'See It In Action', href: '/demo' },
  compare: [
    { label: 'Setup Time', us: '< 72 hours', them: '3–6 months' },
    { label: 'User Interface', us: 'Modern & Fast', them: 'Clunky & Dated' },
    { label: 'Hidden Fees', us: 'None', them: 'High' },
    { label: 'Updates', us: 'Continuous, Free', them: 'Annual, Paid' },
  ],
  stats: [
    { target: 24, suffix: '/7', label: 'Expert support' },
    /* Pending client confirmation: 45+ was formerly a country count. Marked in markup with data-pending="industries-value". */
    { target: 45, suffix: '+', label: 'Industries', pendingKey: 'industries-value', testId: 'text-kpi-industries' },
    { target: 4.9, decimals: 1, suffix: '/5', label: 'Customer rating' },
    { target: 72, prefix: '<', suffix: 'h', label: 'Setup time' },
  ] as { target: number; decimals?: number; prefix?: string; suffix: string; label: string; pendingKey?: string; testId?: string }[],
};

/* Brand-neutral tiles: generic icons only, no third-party logos. */
export const HOME_INTEGRATIONS = {
  eyebrow: 'Seamless integrations',
  titleBefore: 'Connects With Your',
  titleHighlight: 'Favorite Tools',
  lead: 'GeniusPayHR integrates seamlessly with the tools you already use, making data flow automatically across your entire tech stack.',
  tools: [
    { name: 'Slack', icon: MessageSquare, tone: 'red' },
    { name: 'QuickBooks', icon: FileSpreadsheet, tone: 'green' },
    { name: 'Zoom', icon: Video, tone: 'blue' },
    { name: 'Microsoft 365', icon: LayoutPanelTop, tone: 'indigo' },
    { name: 'Google Workspace', icon: Globe, tone: 'teal' },
    { name: 'Salesforce', icon: Cloud, tone: 'sky' },
    { name: 'Dropbox', icon: Box, tone: 'purple' },
    { name: 'Zapier', icon: Zap, tone: 'orange' },
  ] as { name: string; icon: LucideIcon; tone: Tone }[],
};

export const HOME_RESOURCES = {
  eyebrow: 'Resources & Insights',
  titleBefore: 'Stay Ahead in',
  titleHighlight: 'HR',
  viewAll: { label: 'View All Editions', href: '/resources' },
  items: [
    { tag: 'AI & Data', kind: 'REPORT', title: 'State of Employee Engagement in IT', icon: Sparkles, grad: 'purple' },
    { tag: 'Payroll', kind: 'GUIDE', title: 'The 2026 Guide to Indian Payroll Compliance', icon: TrendingUp, grad: 'green' },
    { tag: 'Compliance', kind: 'WEBINAR', title: 'Mastering the New Labour Codes', icon: Newspaper, grad: 'orange' },
    { tag: 'Culture', kind: 'CASE STUDY', title: 'How Nexus scaled from 50 to 500 employees', icon: Lightbulb, grad: 'fire' },
  ] as { tag: string; kind: string; title: string; icon: LucideIcon; grad: 'purple' | 'green' | 'orange' | 'fire' }[],
};

export const HOME_TESTIMONIALS = {
  eyebrow: 'Customer Stories',
  titleBefore: 'Trusted by',
  titleHighlight: 'Industry Leaders',
  lead: 'See how companies transform their HR operations with GeniusPayHR',
};

export const HOME_CONTACT = {
  titleBefore: 'Ready to upgrade',
  titleAccent: 'your',
  titleHighlight: 'HR experience?',
  text: 'Talk to our experts today to see how GeniusPayHR can be configured for your specific needs.',
  call: { label: 'Call Us (24/7)', value: '+91 1800-123-4567', href: 'tel:+9118001234567' },
  email: { label: 'Email Sales', value: 'hello@geniuspayhr.com', href: 'mailto:hello@geniuspayhr.com' },
  formTitle: 'Send Us a Message',
};
