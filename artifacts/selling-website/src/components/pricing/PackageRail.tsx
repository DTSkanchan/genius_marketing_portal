import type { CSSProperties, ReactNode } from 'react';

interface PackageRailProps<T extends { id: string | number }> {
  packages: T[];
  renderCard: (pkg: T, index: number) => ReactNode;
  label?: string;
}

/* Size against the actual container, not the viewport; fewer than five cards fill the row. */
export function PackageRail<T extends { id: string | number }>({ packages, renderCard, label = 'Pricing packages' }: PackageRailProps<T>) {
  return (
    <div
      role="region"
      aria-label={`${label}, scrollable`}
      tabIndex={0}
      className="-mx-4 overflow-x-auto px-4 pt-8 pb-6 snap-x snap-mandatory focus-visible:outline-2 focus-visible:outline-primary"
    >
      <ul
        className="package-rail-list grid grid-flow-col gap-6 items-stretch"
        style={{ '--package-count': Math.max(1, packages.length) } as CSSProperties}
      >
        {packages.map((pkg, i) => (
          <li
            key={pkg.id}
            className="snap-start min-w-0 flex"
          >
            <div className="w-full flex">{renderCard(pkg, i)}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
