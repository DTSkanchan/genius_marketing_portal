import { HOME_CONTENT } from '@/data/homeContent';

// Only the two existing published values are retained. New metrics require verified counts.
export function HomeMetrics() {
  return (
    <section aria-label="GeniusPayHR at a glance" className="py-16 bg-gradient-to-r from-[var(--color-core-hr)] via-[var(--color-payroll)] to-[var(--color-attendance)] text-white">
      <div className="container mx-auto px-4 md:px-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8">
          {HOME_CONTENT.stats.map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-white/25 bg-white/10 p-5 md:p-8 text-center backdrop-blur-sm">
              <div className="font-display text-3xl md:text-5xl font-bold mb-3">
                {stat.value ?? <span className="text-xl md:text-2xl font-medium">To be confirmed</span>}
              </div>
              <div className="text-sm md:text-base font-semibold text-white/95">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}