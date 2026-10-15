import { useEffect } from 'react';
import HomeHuman from '@/pages/HomeHuman';

export type PreviewPalette = 'genius-navy' | 'navy-warm' | 'soft-pink';

/* Review-only, unlisted palette previews. Not linked anywhere, noindex.
   Delete these routes once the client chooses a palette. */
export function PalettePreview({ palette }: { palette: PreviewPalette }) {
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    meta.setAttribute('data-preview-noindex', palette);
    document.head.appendChild(meta);
    const existing = document.querySelector<HTMLMetaElement>('meta[name="robots"]:not([data-preview-noindex])');
    const previous = existing?.content;
    if (existing) existing.content = 'noindex, nofollow';
    return () => {
      meta.remove();
      if (existing && previous) existing.content = previous;
    };
  }, [palette]);

  return (
    <div data-palette={palette} data-testid={`preview-palette-${palette}`}>
      <HomeHuman />
    </div>
  );
}

export const GeniusNavyPreview = () => <PalettePreview palette="genius-navy" />;
export const NavyWarmPreview = () => <PalettePreview palette="navy-warm" />;
