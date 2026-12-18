import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { useGetModules, useGetPackages } from '@workspace/api-client-react';
import type { AdminCycle, AdminModule, AdminPackage as Package } from '@workspace/api-client-react';
import { Check, Minus, LayoutGrid } from 'lucide-react';
import { Link } from 'wouter';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { getWebsitePackages } from '@/components/pricing/websitePackages';
import { hasPackageTrial } from '@/lib/package-modules';
import {
  cycleMeta,
  firstOfferedCycle,
  inr,
  offeredCycles,
  packagePriceForCycle,
  UNAVAILABLE_CYCLE_MESSAGE,
} from '@/lib/checkout/pricing';

type StickyCompareLayout = {
  visible: boolean;
  left: number;
  width: number;
  scrollLeft: number;
  columnWidths: number[];
};

function StickyComparisonHeader({
  scrollRef,
  tableRef,
  packages,
  rawPackages,
  cycle,
  cycleSuffix,
}: {
  scrollRef: RefObject<HTMLDivElement | null>;
  tableRef: RefObject<HTMLTableElement | null>;
  packages: ReturnType<typeof getWebsitePackages>;
  rawPackages: Package[];
  cycle: AdminCycle;
  cycleSuffix: string;
}) {
  const [layout, setLayout] = useState<StickyCompareLayout>({
    visible: false, left: 0, width: 0, scrollLeft: 0, columnWidths: [],
  });

  useEffect(() => {
    const scroller = scrollRef.current;
    const table = tableRef.current;
    if (!scroller || !table) return;

    let frame = 0;
    const update = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const scrollerRect = scroller.getBoundingClientRect();
        const tableRect = table.getBoundingClientRect();
        const headerRect = table.tHead?.getBoundingClientRect();
        const columnWidths = Array.from(table.tHead?.rows[0]?.cells ?? [])
          .map(cell => cell.getBoundingClientRect().width);
        const next: StickyCompareLayout = {
          visible: !!headerRect && headerRect.bottom <= 0 && tableRect.bottom > 88,
          left: scrollerRect.left,
          width: scrollerRect.width,
          scrollLeft: scroller.scrollLeft,
          columnWidths,
        };
        setLayout(previous => {
          const sameColumns = previous.columnWidths.length === next.columnWidths.length
            && previous.columnWidths.every((width, index) => Math.abs(width - (next.columnWidths[index] ?? 0)) < 0.5);
          if (previous.visible === next.visible
            && Math.abs(previous.left - next.left) < 0.5
            && Math.abs(previous.width - next.width) < 0.5
            && Math.abs(previous.scrollLeft - next.scrollLeft) < 0.5
            && sameColumns) return previous;
          return next;
        });
      });
    };
    const resizeObserver = new ResizeObserver(update);
    resizeObserver.observe(scroller);
    resizeObserver.observe(table);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    scroller.addEventListener('scroll', update, { passive: true });
    update();

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      scroller.removeEventListener('scroll', update);
    };
  }, [scrollRef, tableRef, packages.length]);

  if (!layout.visible || layout.width <= 0 || layout.columnWidths.length !== packages.length + 1) return null;

  const innerWidth = layout.columnWidths.reduce((total, width) => total + width, 0);
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 z-[60] overflow-hidden border-b border-border bg-card shadow-lg"
      data-testid="sticky-comparison-header"
      style={{ left: layout.left, width: layout.width, height: 88 }}
    >
      <div
        className="relative h-full"
        style={{ width: innerWidth }}
      >
        <div
          className="absolute inset-y-0 left-0 z-10 flex items-center border-r border-border bg-muted px-4 text-sm font-bold text-foreground"
          style={{ width: layout.columnWidths[0] }}
        >
          Modules included
        </div>
        <div
          className="absolute inset-y-0 top-0 flex"
          style={{
            left: layout.columnWidths[0],
            transform: `translateX(-${layout.scrollLeft}px)`,
          }}
        >
          {packages.map((pkg, index) => {
            const rawPkg = rawPackages.find(p => String(p.id) === pkg.id);
            const custom = pkg.isCustom || pkg.tier === 'custom';
            const price = rawPkg ? packagePriceForCycle(rawPkg, cycle) : null;
            return (
              <div key={pkg.id} className="flex min-w-0 flex-col justify-center border-r border-border px-3 py-2" style={{ width: layout.columnWidths[index + 1] }}>
                <span className="truncate text-sm font-bold text-foreground">{pkg.name}</span>
                <span className="truncate text-xs text-muted-foreground">{pkg.employeeLimits}</span>
                <span className="truncate text-xs font-semibold text-foreground">
                  {custom ? 'Custom' : price === null ? UNAVAILABLE_CYCLE_MESSAGE : `${inr(price)} ${cycleSuffix}`}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function Compare() {
  const { data: packages, isLoading: packagesLoading } = useGetPackages();
  const { data: modules, isLoading: modulesLoading } = useGetModules();
  return <CompareView packages={packages} modules={modules} isLoading={packagesLoading || modulesLoading} />;
}

/* The table supports additional public packages without widening the page. */
export function CompareView({
  packages,
  modules,
  isLoading,
}: {
  packages?: Package[];
  modules?: AdminModule[];
  isLoading: boolean;
}) {

  const rawPackages = packages ?? [];
  const availableCycles = offeredCycles(rawPackages);
  const [cycle, setCycle] = useState<AdminCycle>(() => firstOfferedCycle(rawPackages, 3));
  const comparisonScrollRef = useRef<HTMLDivElement>(null);
  const comparisonTableRef = useRef<HTMLTableElement>(null);

  useEffect(() => {
    if (rawPackages.length > 0 && !availableCycles.some(c => c.id === cycle)) {
      setCycle(firstOfferedCycle(rawPackages));
    }
  }, [rawPackages.length, availableCycles, cycle]);

  if (isLoading) {
    return (
      <AppLayout>
        <div className="container mx-auto px-4 py-32 flex justify-center">
          <div className="animate-pulse w-full max-w-6xl h-[600px] bg-muted rounded-3xl" />
        </div>
      </AppLayout>
    );
  }

  const publicPackages = getWebsitePackages(rawPackages, modules);
  const activeMeta = cycleMeta(cycle);

  // Preserve A2 sort order across all packages represented in the comparison matrix
  const packageIdSet = new Set((packages ?? []).map(p => p.id));
  const allModules = (modules ?? []).filter(m =>
    Array.isArray(m.packageIds) && m.packageIds.some(id => packageIdSet.has(id)),
  );

  return (
    <AppLayout>
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-background border-border pt-32 pb-32 border-none">
        <div className="absolute inset-0 bg-dot-pattern opacity-40 pointer-events-none" />
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-bl from-[var(--color-compliance)]/20 via-[var(--color-highlight)]/10 to-transparent rounded-full blur-[100px] opacity-60 -translate-y-1/3 translate-x-1/4 pointer-events-none" />

        <div className="container mx-auto px-4 text-center max-w-4xl relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-muted/50 border border-border mb-8">
            <LayoutGrid className="w-4 h-4 text-[var(--color-compliance)]" />
            <span className="text-sm font-bold tracking-wide text-foreground uppercase">Feature Matrix</span>
          </div>

          <h1 className="font-display font-extrabold mb-8 text-foreground leading-[1.1] text-5xl md:text-7xl tracking-normal">
            Compare plans <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-compliance)] to-[var(--color-highlight)]">feature by feature.</span>
          </h1>
          <p className="text-muted-foreground dark:text-slate-300 text-xl max-w-2xl mx-auto leading-relaxed">
            Dive deep into the capabilities of each tier to find the perfect fit for your organizational needs.
          </p>
        </div>
      </div>

      {/* Comparison Table Section */}
      <div className="py-24 pb-32 relative bg-muted">
        <div className="container mx-auto px-4 max-w-[1536px]">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
            <p className="text-sm text-muted-foreground">Provisional pricing and features — final content pending client approval.</p>
            <div
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-2xl sm:rounded-full bg-card border border-border shadow-sm self-start md:self-auto shrink-0"
              role="group"
              aria-label="Billing cycle"
              data-testid="compare-cycle-switcher"
            >
              {availableCycles.map(c => {
                const active = cycle === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCycle(c.id as AdminCycle)}
                    className={cn(
                      'px-4 py-1.5 rounded-full text-sm font-semibold transition-all whitespace-nowrap',
                      active
                        ? 'bg-[var(--color-core-hr)] text-white shadow-sm'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>
          <StickyComparisonHeader
            scrollRef={comparisonScrollRef}
            tableRef={comparisonTableRef}
            packages={publicPackages}
            rawPackages={rawPackages}
            cycle={cycle}
            cycleSuffix={activeMeta.suffix}
          />
          <div ref={comparisonScrollRef} role="region" aria-label="Package comparison, scrollable" tabIndex={0} className="bg-card overflow-x-auto relative z-10 rounded-[3rem] border-0 shadow-2xl" data-testid="comparison-scroll">
            <table ref={comparisonTableRef} className="comparison-table text-left border-collapse" style={{ '--package-count': Math.max(1, publicPackages.length) } as CSSProperties}>
              <colgroup><col style={{ width: '200px' }} />{publicPackages.map(pkg => <col key={pkg.id} />)}</colgroup>
              <thead>
                <tr>
                  <th className="p-4 md:p-5 bg-muted border-b border-border sticky left-0 z-20 shadow-[1px_0_0_0_var(--color-border)] align-bottom">
                    <h2 className="font-display text-3xl font-bold text-foreground mb-2">Modules included</h2>
                    <p className="text-sm text-muted-foreground font-normal">Compare what's included</p>
                  </th>

                  {publicPackages.map((pkg) => {
                    const isHighlighted = pkg.marketingBadges?.length > 0;
                    const isTrial = hasPackageTrial(pkg);
                    const rawPkg = rawPackages.find(p => String(p.id) === pkg.id);
                    const isCustomPlan = pkg.isCustom || pkg.tier === 'custom';
                    const cyclePrice = rawPkg ? packagePriceForCycle(rawPkg, cycle) : null;
                    const unavailableCycle = !isCustomPlan && cyclePrice === null;
                    const ctaHref = isCustomPlan
                      ? `/contact?packageId=${pkg.id}`
                      : isTrial
                        ? '/trial'
                        : `/checkout?packageId=${pkg.id}&cycle=${cycle}`;
                    const ctaLabel = isCustomPlan
                      ? 'Contact sales'
                      : isTrial
                        ? 'Start trial'
                        : 'Buy now';
                    return (
                      <th key={pkg.id} className={cn(
                        "p-4 md:p-5 border-b border-border text-center relative align-top break-words",
                        isHighlighted ? "bg-[var(--color-attendance)]/10" : "bg-card"
                      )}>
                        {isHighlighted && (
                          <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-[var(--color-payroll)] to-[var(--color-performance)]" />
                        )}
                        {isHighlighted && (
                          <div className="inline-block px-3 py-1 bg-[var(--color-payroll)] text-white text-[10px] font-black uppercase tracking-widest rounded-full mb-4">
                            Recommended
                          </div>
                        )}
                        <h3 className="font-display text-2xl font-bold mb-2 text-foreground">{pkg.name}</h3>
                        <p className="text-sm text-muted-foreground font-medium mb-4 bg-muted py-1.5 px-3 rounded-full inline-block">{pkg.employeeLimits}</p>

                        <div className="mb-6 min-h-[2.5rem] flex items-center justify-center">
                          {isCustomPlan ? (
                            <span className="text-lg font-bold text-foreground">Custom</span>
                          ) : cyclePrice !== null ? (
                            <span className="font-display text-2xl font-extrabold text-foreground">
                              {inr(cyclePrice)}
                              <span className="text-xs font-medium text-muted-foreground ml-1">{activeMeta.suffix}</span>
                            </span>
                          ) : (
                            <span className="text-xs font-semibold text-muted-foreground" data-testid={`compare-unavailable-${pkg.id}`}>
                              {UNAVAILABLE_CYCLE_MESSAGE}
                            </span>
                          )}
                        </div>

                        {unavailableCycle ? (
                          <Button
                            type="button"
                            disabled
                            data-testid={`compare-disabled-${pkg.id}`}
                            className="w-full rounded-2xl h-12 font-bold bg-muted text-muted-foreground"
                          >
                            {ctaLabel}
                          </Button>
                        ) : (
                          <Button asChild className={cn(
                              "w-full rounded-2xl h-12 font-bold transition-all shadow-sm",
                              isHighlighted
                                ? "bg-[var(--color-payroll)] hover:bg-[var(--color-payroll)]/90 text-white border-0"
                                : "bg-muted hover:bg-slate-200 dark:hover:bg-slate-700 text-foreground"
                            )}>
                            <Link href={ctaHref}>
                              {ctaLabel}
                            </Link>
                          </Button>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {/* Modules rows (A2 sort order) */}
                {allModules.map((mod) => (
                  <tr key={mod.id} className="hover:bg-muted/50 dark:hover:bg-slate-900/50 transition-colors group">
                    <td className="p-6 px-8 md:px-10 border-b border-border/50 font-semibold text-foreground sticky left-0 bg-card group-hover:bg-muted/50 dark:group-hover:bg-slate-900/50 z-10 shadow-[1px_0_0_0_var(--color-border)]">
                      {mod.name}
                    </td>
                    {publicPackages.map((pkg) => {
                      const hasMod = mod.packageIds.includes(Number(pkg.id));
                      const isHighlighted = pkg.marketingBadges?.length > 0;
                      return (
                        <td key={pkg.id} className={cn(
                          "p-6 border-b border-border/50 text-center transition-colors",
                          isHighlighted ? "bg-[var(--color-attendance)]/5 group-hover:bg-[var(--color-attendance)]/10" : ""
                        )}>
                          {hasMod ? (
                            <div className="w-8 h-8 rounded-full bg-[var(--color-attendance)]/15 flex items-center justify-center mx-auto">
                              <Check className="w-4 h-4 text-[var(--color-attendance)]" />
                            </div>
                          ) : (
                            <Minus className="w-5 h-5 text-slate-300 dark:text-slate-700 mx-auto" />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}

                {/* Support row */}
                <tr>
                  <td className="p-8 md:p-10 font-bold text-foreground sticky left-0 bg-muted z-10 shadow-[1px_0_0_0_var(--color-border)] rounded-bl-[2.5rem]">
                    Support SLA
                  </td>
                  {publicPackages.map((pkg, idx) => {
                    const isHighlighted = pkg.marketingBadges?.length > 0;
                    return (
                      <td key={pkg.id} className={cn(
                        "p-8 md:p-10 text-center text-sm font-bold text-foreground",
                        isHighlighted ? "bg-[var(--color-attendance)]/10" : "bg-muted",
                        idx === publicPackages.length - 1 ? "rounded-br-[2.5rem]" : ""
                      )}>
                        {pkg.supportLevel}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bottom CTA */}
      <div className="py-24 relative overflow-hidden bg-[var(--color-navy)] text-white">
        <div className="absolute inset-0 bg-dot-pattern opacity-10 pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-[var(--color-compliance)]/30 rounded-full blur-[120px] pointer-events-none" />

        <div className="container mx-auto px-4 text-center relative z-10 max-w-3xl">
          <h2 className="font-display text-4xl md:text-5xl font-bold mb-8">Need custom requirements?</h2>
          <p className="text-xl text-slate-300 mb-10">
            For businesses with complex organizational structures, multiple entities, or bespoke integrations, our Enterprise plan covers it all.
          </p>
          <Button asChild size="lg" className="h-16 px-10 rounded-full text-lg font-bold bg-white text-foreground hover:bg-slate-100 shadow-xl">
  <Link href="/contact">
              Contact Enterprise Sales
            </Link>
</Button>
        </div>
      </div>
    </AppLayout>
  );
}
