import { useId, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

interface PackageFeaturesProps {
  features: string[];
  packageName: string;
  accent?: string;
}

export function PackageFeatures({ features, packageName, accent = 'var(--color-payroll)' }: PackageFeaturesProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <div className="mb-8">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(v => !v)}
        className="flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-muted/60 px-4 py-3 text-left text-sm font-bold text-foreground focus-visible:outline-2 focus-visible:outline-primary"
        data-testid={`button-features-${packageName}`}
      >
        <span>{open ? 'Hide' : 'Show'} {packageName} features <span className="font-medium text-muted-foreground">(provisional)</span></span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <div id={panelId} role="region" aria-label={`${packageName} features, provisional`} hidden={!open} className="pt-4">
        <p className="mb-4 text-xs font-medium text-muted-foreground">Provisional list. Feature structure is pending approval.</p>
        <ul className="space-y-3">
          {features.map((f, i) => (
            <li key={i} className="flex items-start gap-3 text-sm text-foreground">
              <Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color: accent }} />
              <span>{f}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
