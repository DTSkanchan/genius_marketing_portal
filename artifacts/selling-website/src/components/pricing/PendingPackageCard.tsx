import type { WebsitePackage } from './websitePackages';

export function PendingPackageCard({ pkg }: { pkg: WebsitePackage }) {
  return (
    <div className="flex w-full flex-col rounded-3xl border border-dashed border-border bg-card p-6 shadow-sm" data-testid={`card-${pkg.id}`}>
      <span className="mb-6 self-start rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">Details pending</span>
      <h3 className="mb-3 font-display text-3xl font-bold text-foreground">{pkg.name}</h3>
      <p className="mb-8 text-sm leading-relaxed text-muted-foreground">{pkg.publicDescription}</p>
      <p className="mb-8 font-display text-2xl font-bold text-muted-foreground">To be confirmed</p>
      <div className="mt-auto space-y-3 border-t border-border pt-6 text-sm text-muted-foreground">
        <p>Pricing pending approval</p>
        <p>Features pending approval</p>
        <p>Not available for checkout yet</p>
      </div>
    </div>
  );
}
