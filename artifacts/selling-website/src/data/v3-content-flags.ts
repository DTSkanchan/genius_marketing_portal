/**
 * Client-pending content on the Genius V3 pages. Every default equals the design files
 * (design-reference/genius-v3). Change values here only; the generated pages read them.
 */

/** Home "Powering HR for 500+ companies" marquee (index.html .marquee-track). */
export const V3_CLIENT_NAMES: readonly string[] = ['Acme Corp', 'TechFlow', 'Nexus', 'GlobalSystems', 'Innovate HR', 'Vertex'];

export interface V3Testimonial {
  quote: string;
  name: string;
  role: string;
  avatarClass: 'av1' | 'av2' | 'av3' | 'av4';
  metrics: ReadonlyArray<readonly [value: string, label: string]>;
}

/** Home testimonial carousel (index.html #carousel .slide). */
export const V3_TESTIMONIALS: readonly V3Testimonial[] = [
  {
    quote: '"GeniusPAYHR transformed our HR operations. We\'ve reduced payroll processing time by 75% and our employees love the self-service portal. The ROI was visible within the first quarter."',
    name: 'Sarah Chen', role: 'VP of HR, TechCorp Industries', avatarClass: 'av1',
    metrics: [['75%', 'Time saved'], ['340%', 'ROI']],
  },
  {
    quote: '"Managing attendance across twelve locations used to be a daily headache. With geofencing and automated shift scheduling, we cut attendance errors almost to zero."',
    name: 'Marcus Reed', role: 'Operations Director, Northwind Logistics', avatarClass: 'av2',
    metrics: [['92%', 'Fewer errors'], ['210%', 'ROI']],
  },
  {
    quote: '"The migration was effortless and the support team was with us at every step. Our hiring pipeline is now twice as fast and every candidate is tracked in one place."',
    name: 'Priya Nair', role: 'Head of People, Brightwave Systems', avatarClass: 'av3',
    metrics: [['2x', 'Faster hiring'], ['280%', 'ROI']],
  },
  {
    quote: '"Multi-currency payroll across our offices used to take a week of spreadsheets. Now it runs automatically, and compliance reporting is ready whenever auditors ask."',
    name: 'Daniel Okafor', role: 'CFO, Meridian Global', avatarClass: 'av4',
    metrics: [['85%', 'Time saved'], ['310%', 'ROI']],
  },
];

/** Home stats strip, third counter (index.html #stats). */
export const V3_PAYSLIPS = { target: '50', suffix: '+', label: 'Payslips', sub: 'Served' } as const;

/** Annotation lines shown on the pages, exactly as written in the design. */
export const V3_ANNOTATIONS = {
  provisionalPricing: 'Provisional pricing and features — final content pending client approval.',
  moduleMetrics: 'Illustrative module metrics — final figures pending client confirmation.',
  industries: '45+ pending client confirmation; previously a country count.',
} as const;

/** Home "Difference" stats, Industries counter (index.html .dx-stats). */
export const V3_INDUSTRIES = { target: '45', suffix: '+' } as const;
