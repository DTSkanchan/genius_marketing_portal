import { ShieldCheck, Clock, Users, Zap, FileText, Star, Briefcase, BarChart3, Building, Globe } from 'lucide-react';

export const LOGOS = ["Acme Corp", "TechFlow", "Nexus", "GlobalSystems", "Innovate HR", "Vertex"];

export const EXPLORE_MODULES = [
  { id: 'payroll', label: 'Payroll', color: 'var(--color-payroll)',
    features: ['Automated PF, ESI, PT', 'One-click pay slip generation', 'TDS calculation & Form 16', 'Bank integrations'],
    stats: [ { label: 'Time Saved', value: '80%' }, { label: 'Accuracy', value: '99.9%' }, { label: 'Disbursals', value: 'Instant' } ] },
  { id: 'attendance', label: 'Time & Attendance', color: 'var(--color-attendance)',
    features: ['Biometric & Geo-fencing', 'Shift & Roster Management', 'Overtime calculation', 'Real-time tracking'],
    stats: [ { label: 'Compliance', value: '100%' }, { label: 'Discrepancies', value: '0' }, { label: 'Tracking', value: 'Real-time' } ] },
  { id: 'recruitment', label: 'Recruitment & ATS', color: 'var(--color-recruitment)',
    features: ['Job board syndication', 'AI resume screening', 'Interview scheduling', 'Offer letter generation'],
    stats: [ { label: 'Time to Hire', value: '-40%' }, { label: 'Quality', value: 'Top 10%' }, { label: 'Sourcing', value: '5x Faster' } ] },
  { id: 'performance', label: 'Performance', color: 'var(--color-performance)',
    features: ['OKRs & Goal setting', '360° Feedback', 'Continuous check-ins', 'Appraisal cycles'],
    stats: [ { label: 'Engagement', value: '+35%' }, { label: 'Turnover', value: '-15%' }, { label: 'Goal Alignment', value: '100%' } ] },
  { id: 'leave', label: 'Leave', color: 'var(--color-highlight)',
    features: ['Custom leave policies', 'Multi-level approval workflows', 'Holiday calendar', 'Accrual logic'],
    stats: [ { label: 'Admin Time', value: '-90%' }, { label: 'Self-serve', value: '100%' }, { label: 'Errors', value: '0' } ] },
  { id: 'analytics', label: 'Analytics & Reports', color: 'var(--color-core-hr)',
    features: ['Headcount & Diversity', 'Turnover analytics', 'Compensation planning', 'Custom report builder'],
    stats: [ { label: 'Insights', value: 'Real-time' }, { label: 'Data accuracy', value: '100%' }, { label: 'Reports', value: '50+' } ] },
  { id: 'learning', label: 'Learning & Development', color: 'var(--color-compliance)',
    features: ['LMS Integration', 'Skill gap analysis', 'Certification tracking', 'Training budgets'],
    stats: [ { label: 'Completion', value: '85%' }, { label: 'Upskilling', value: 'Continuous' }, { label: 'Compliance', value: '100%' } ] },
  { id: 'hr_admin', label: 'HR Administration', color: 'var(--color-navy)',
    features: ['Employee self-service', 'Document management', 'Helpdesk ticketing', 'Asset tracking'],
    stats: [ { label: 'Queries', value: '-70%' }, { label: 'Paperless', value: '100%' }, { label: 'SLA', value: '<2hrs' } ] },
];

export const HOME_CONTENT = {
  hero: {
    titlePrefix: "Transform Your ",
    titleHighlight: "HR Operations",
    titleSuffix: " with AI-Powered ERP",
    subtitle: "Unify your workforce, automate complex payroll compliance, and drive performance with a platform that adapts to your growth.",
    trust1: "SOC 2 Compliant",
    trust2: "99.9% Uptime SLA",
  },
  logos: {
    kicker: "Powering HR for 500+ Companies Worldwide"
  },
  stats: [
    { value: '500+', label: 'Companies' },
    { value: '100k+', label: 'Employees Managed' },
    { value: '45+', label: 'Countries Served' },
    { value: '99.9%', label: 'Uptime' }
  ],
  banner: {
    title: "Empower your workforce to do their best work",
  },
  kpi: [
    { value: "₹10B+", label: "Payroll Processed Monthly" },
    { value: "2.5M+", label: "Attendance Events Daily" },
    { value: "0", label: "Compliance Penalties" }
  ],
  everythingYouNeed: {
    kicker: "Complete HR Suite",
    title: "Everything You Need to Manage Your Workforce",
    subtitle: "A unified platform built for speed, accuracy, and employee satisfaction.",
    modules: [
      { title: 'Employee Management', icon: Users, color: 'var(--color-core-hr)', bg: 'bg-indigo-50' },
      { title: 'Smart Payroll', icon: Zap, color: 'var(--color-payroll)', bg: 'bg-green-50' },
      { title: 'Time & Attendance', icon: Clock, color: 'var(--color-attendance)', bg: 'bg-red-50' },
      { title: 'Leave Management', icon: FileText, color: 'var(--color-highlight)', bg: 'bg-amber-50' },
      { title: 'Performance & Goals', icon: Star, color: 'var(--color-performance)', bg: 'bg-teal-50' },
      { title: 'Recruitment & ATS', icon: Briefcase, color: 'var(--color-recruitment)', bg: 'bg-orange-50' },
      { title: 'Analytics & Reports', icon: BarChart3, color: 'var(--color-core-hr)', bg: 'bg-blue-50' },
      { title: 'Compliance & Security', icon: ShieldCheck, color: 'var(--color-compliance)', bg: 'bg-purple-50' }
    ]
  },
  explore: {
    kicker: "Powered by AI",
    title: "Explore Our HRMS Modules"
  },
  whyChooseUs: {
    kicker: "Why Choose Us",
    title: "Built to Scale With You",
    items: [
      { title: 'AI-Powered Automation', desc: 'Eliminate manual data entry and let AI handle the heavy lifting.', color: 'var(--color-core-hr)', icon: Zap },
      { title: 'Save 80% of HR Time', desc: 'Redirect focus from administrative tasks to strategic people initiatives.', color: 'var(--color-payroll)', icon: Clock },
      { title: 'Enterprise-Grade Security', desc: 'Bank-level encryption, SOC 2 compliance, and role-based access.', color: 'var(--color-compliance)', icon: ShieldCheck },
      { title: 'Reduce Costs by 60%', desc: 'Consolidate multiple tools into one unified platform.', color: 'var(--color-recruitment)', icon: BarChart3 },
      { title: 'Built for Every Team Size', desc: 'From 50 to 50,000 employees, our architecture scales seamlessly.', color: 'var(--color-highlight)', icon: Building },
      { title: 'Real-Time Analytics', desc: 'Make data-driven decisions with instant access to workforce metrics.', color: 'var(--color-performance)', icon: Globe },
    ]
  },
  pricing: {
    kicker: "Simple, Transparent Pricing",
    title: "Choose the right plan for your team"
  }
};