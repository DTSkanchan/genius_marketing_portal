import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { filterSearchableOptions, type SearchableOption } from '@/lib/searchable-select';
import { cn } from '@/lib/utils';

const MAX_RENDERED_OPTIONS = 150;

export interface SearchableSelectProps {
  id?: string;
  ariaLabel?: string;
  value: number | null | undefined;
  options: ReadonlyArray<SearchableOption>;
  onChange: (value: number) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  popoverClassName?: string;
  testId?: string;
}

export function SearchableSelect({
  id,
  ariaLabel,
  value,
  options,
  onChange,
  placeholder = 'Select an option',
  searchPlaceholder = 'Search…',
  emptyText = 'No matches found.',
  disabled = false,
  className,
  style,
  popoverClassName,
  testId,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(
    () => (value != null ? options.find((o) => o.value === value) : undefined),
    [options, value],
  );

  const filtered = useMemo(
    () => filterSearchableOptions(options, query),
    [options, query],
  );

  const visible = useMemo(
    () => filtered.slice(0, MAX_RENDERED_OPTIONS),
    [filtered],
  );

  useEffect(() => {
    if (open) {
      setActiveIndex(0);
      const timer = requestAnimationFrame(() => searchInputRef.current?.focus());
      return () => cancelAnimationFrame(timer);
    }
    setQuery('');
    return undefined;
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleSelect = (optionValue: number) => {
    onChange(optionValue);
    setOpen(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (visible.length ? (prev + 1) % visible.length : 0));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) =>
        visible.length ? (prev - 1 + visible.length) % visible.length : 0,
      );
    } else if (event.key === 'Enter' && visible[activeIndex]) {
      event.preventDefault();
      handleSelect(visible[activeIndex].value);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={(next) => !disabled && setOpen(next)}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-label={ariaLabel}
          disabled={disabled}
          data-testid={testId}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            textAlign: 'left',
            ...style,
          }}
          className={cn(
            'flex items-center justify-between gap-2 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50 disabled:cursor-not-allowed',
            className,
          )}
        >
          <span
            className={cn('truncate', !selected && 'text-muted-foreground')}
            style={{
              minWidth: 0,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {selected ? selected.label : placeholder}
          </span>
          <ChevronDown
            aria-hidden="true"
            className="h-4 w-4 shrink-0 opacity-60"
            style={{ flexShrink: 0 }}
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={4}
        className={cn(
          'z-[120] w-[max(var(--radix-popover-trigger-width),240px)] max-w-[90vw] p-0 overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-lg',
          popoverClassName,
        )}
      >
        <div className="flex items-center gap-2 border-b border-border px-3 py-2 bg-background">
          <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="w-full min-w-0 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                searchInputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="rounded p-0.5 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <div role="listbox" className="max-h-60 overflow-y-auto p-1">
          {visible.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">{emptyText}</p>
          ) : (
            visible.map((opt, idx) => {
              const isSelected = selected?.value === opt.value;
              const isHighlighted = idx === activeIndex;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleSelect(opt.value)}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors',
                    isHighlighted ? 'bg-accent text-accent-foreground' : 'text-foreground hover:bg-accent/60',
                    isSelected && 'font-semibold',
                  )}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-primary" />}
                </button>
              );
            })
          )}
          {filtered.length > MAX_RENDERED_OPTIONS && (
            <p className="px-2.5 py-1.5 text-center text-xs text-muted-foreground border-t border-border mt-1">
              Showing first {MAX_RENDERED_OPTIONS} of {filtered.length} matches — keep typing to narrow down.
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
