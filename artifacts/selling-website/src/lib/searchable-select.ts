export interface SearchableOption {
  value: number;
  label: string;
  keywords?: string;
}

/**
 * Case-insensitive substring filter across option labels and optional keywords
 * (for example, country name, ISO code, and dial code like "+91" or "91").
 */
export function filterSearchableOptions(
  options: ReadonlyArray<SearchableOption>,
  query: string,
): SearchableOption[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [...options];
  const terms = normalized.split(/\s+/).filter(Boolean);
  return options.filter((opt) => {
    const haystack = `${opt.label} ${opt.keywords ?? ''}`.toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}
