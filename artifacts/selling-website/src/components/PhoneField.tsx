import { useEffect, useId, useMemo } from 'react';
import {
  useGetFormLookups,
  getGetFormLookupsQueryKey,
  type AdminCountry,
} from '@workspace/api-client-react';
import {
  findDefaultIndiaId,
  formatCountryOption,
  processPhoneInput,
  sortCountriesWithIndiaFirst,
} from '@/lib/phone';
import { SearchableSelect } from '@/components/SearchableSelect';
import { cn } from '@/lib/utils';

export function usePhoneCountries() {
  const lookups = useGetFormLookups({
    query: { queryKey: getGetFormLookupsQueryKey(), retry: false },
  });
  const countries = useMemo(
    () => sortCountriesWithIndiaFirst(lookups.data?.countries),
    [lookups.data?.countries],
  );
  const defaultIndiaId = useMemo(() => findDefaultIndiaId(countries), [countries]);
  return {
    countries,
    defaultIndiaId,
    isLoading: lookups.isLoading,
    isError: lookups.isError,
    refetch: lookups.refetch,
  };
}

export type PhoneFieldVariant = 'default' | 'demo' | 'home' | 'compact';

export interface PhoneFieldProps {
  id?: string;
  name?: string;
  value: string;
  countryId: number | null;
  onValueChange: (value: string) => void;
  onCountryChange: (countryId: number) => void;
  error?: string | null;
  optional?: boolean;
  disabled?: boolean;
  variant?: PhoneFieldVariant;
  className?: string;
  placeholder?: string;
  countries?: AdminCountry[];
}

export function PhoneField({
  id,
  name = 'phone',
  value,
  countryId,
  onValueChange,
  onCountryChange,
  error,
  optional = false,
  disabled = false,
  variant = 'default',
  className,
  placeholder = '9876543210',
  countries: propCountries,
}: PhoneFieldProps) {
  const generatedId = useId();
  const inputId = id ?? `phone-input-${generatedId}`;
  const selectId = `${inputId}-country`;
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;

  const hook = usePhoneCountries();
  const countries = propCountries ?? hook.countries;
  const defaultIndiaId = useMemo(() => findDefaultIndiaId(countries), [countries]);

  useEffect(() => {
    if ((countryId == null || countryId <= 0) && defaultIndiaId != null) {
      onCountryChange(defaultIndiaId);
    }
  }, [countryId, defaultIndiaId, onCountryChange]);

  const effectiveCountryId =
    countryId != null && countries.some(c => c.id === countryId)
      ? countryId
      : defaultIndiaId;

  const countryOptions = useMemo(
    () =>
      countries.map(c => ({
        value: c.id,
        label: formatCountryOption(c),
        keywords: [c.name, c.code ?? '', c.phoneCode, `+${c.phoneCode.replace(/^\+/, '')}`].join(' '),
      })),
    [countries],
  );
  const countryPlaceholder = hook.isLoading ? 'Loading…' : 'Country';

  const handleInputChange = (raw: string) => {
    const processed = processPhoneInput(raw, countries, effectiveCountryId);
    if (processed.countryId != null && processed.countryId !== effectiveCountryId) {
      onCountryChange(processed.countryId);
    }
    onValueChange(processed.value);
  };

  const describedBy = error ? `${helperId} ${errorId}` : helperId;

  if (variant === 'demo') {
    return (
      <div className={cn('field', className)}>
        <label htmlFor={inputId}>
          Mobile number {!optional && <span>*</span>}
        </label>
        <div
          style={{
            display: 'flex',
            gap: '8px',
            alignItems: 'stretch',
            width: '100%',
          }}
        >
          <SearchableSelect
            id={selectId}
            ariaLabel="Country code"
            disabled={disabled || (!countries.length && hook.isLoading)}
            value={effectiveCountryId}
            options={countryOptions}
            onChange={onCountryChange}
            placeholder={countryPlaceholder}
            searchPlaceholder="Search country or code…"
            emptyText="No country found."
            className={cn(error && 'err')}
            style={{
              flex: '0 0 42%',
              minWidth: '124px',
              maxWidth: '185px',
              border: error ? '1.5px solid #e0357a' : '1.5px solid var(--line, #e2e8f0)',
              background: '#fafaff',
              borderRadius: '12px',
              padding: '0 12px',
              fontSize: '0.9rem',
            }}
          />
          <input
            id={inputId}
            name={name}
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            maxLength={30}
            required={!optional}
            disabled={disabled}
            value={value}
            placeholder={placeholder}
            aria-invalid={!!error}
            aria-describedby={describedBy}
            className={error ? 'err' : undefined}
            style={{
              flex: '1 1 0',
              minWidth: 0,
              border: error ? '1.5px solid #e0357a' : '1.5px solid var(--line, #e2e8f0)',
              background: '#fafaff',
              borderRadius: '12px',
              padding: '14px 14px',
              fontSize: '0.95rem',
            }}
            onChange={e => handleInputChange(e.target.value)}
          />
        </div>
        <div
          id={helperId}
          style={{ fontSize: '12px', color: 'var(--muted, #64748b)', marginTop: '4px' }}
        >
          Without the country code
        </div>
        {error && (
          <p
            id={errorId}
            role="alert"
            style={{ fontSize: '12.5px', color: '#dc2626', marginTop: '4px', marginBottom: 0 }}
          >
            {error}
          </p>
        )}
      </div>
    );
  }

  if (variant === 'home') {
    return (
      <div className={className}>
        <label htmlFor={inputId} className="form-label">
          Mobile number {!optional && '*'}
        </label>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'stretch', width: '100%' }}>
          <SearchableSelect
            id={selectId}
            ariaLabel="Country code"
            disabled={disabled || (!countries.length && hook.isLoading)}
            value={effectiveCountryId}
            options={countryOptions}
            onChange={onCountryChange}
            placeholder={countryPlaceholder}
            searchPlaceholder="Search country or code…"
            emptyText="No country found."
            className={cn('form-control', error && 'is-invalid')}
            style={{
              flex: '0 0 44%',
              minWidth: '120px',
              maxWidth: '180px',
              paddingLeft: '10px',
              paddingRight: '8px',
            }}
          />
          <input
            id={inputId}
            name={name}
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            maxLength={30}
            required={!optional}
            disabled={disabled}
            value={value}
            placeholder={placeholder}
            aria-invalid={!!error}
            aria-describedby={describedBy}
            className={cn('form-control', error && 'is-invalid')}
            style={{ flex: '1 1 0', minWidth: 0, paddingLeft: '12px' }}
            onChange={e => handleInputChange(e.target.value)}
          />
        </div>
        <div
          id={helperId}
          style={{ fontSize: '12px', opacity: 0.78, marginTop: '4px' }}
        >
          Without the country code
        </div>
        {error && (
          <p
            id={errorId}
            role="alert"
            style={{ fontSize: '12.5px', color: '#dc2626', marginTop: '4px', marginBottom: 0 }}
          >
            {error}
          </p>
        )}
      </div>
    );
  }

  const isCompact = variant === 'compact';

  return (
    <div className={cn('space-y-1.5', className)}>
      <label
        htmlFor={inputId}
        className={cn(
          'block font-semibold text-foreground',
          isCompact ? 'text-xs' : 'text-sm leading-none',
        )}
      >
        Mobile number {optional ? '(Optional)' : '*'}
      </label>
      <div className="flex items-stretch gap-2 w-full">
        <SearchableSelect
          id={selectId}
          ariaLabel="Country code"
          disabled={disabled || (!countries.length && hook.isLoading)}
          value={effectiveCountryId}
          options={countryOptions}
          onChange={onCountryChange}
          placeholder={countryPlaceholder}
          searchPlaceholder="Search country or code…"
          emptyText="No country found."
          className={cn(
            'rounded-xl border bg-muted text-foreground text-sm',
            error ? 'border-destructive' : 'border-border',
            isCompact
              ? 'h-9 px-2 text-xs w-[44%] min-w-[104px] max-w-[140px] rounded-md bg-background'
              : 'h-14 px-2.5 w-[44%] min-w-[120px] max-w-[180px]',
          )}
        />
        <input
          id={inputId}
          name={name}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          maxLength={30}
          required={!optional}
          disabled={disabled}
          value={value}
          placeholder={placeholder}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          onChange={e => handleInputChange(e.target.value)}
          className={cn(
            'flex-1 min-w-0 rounded-xl border bg-muted text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50',
            error ? 'border-destructive' : 'border-border',
            isCompact ? 'h-9 px-3 text-xs rounded-md bg-background' : 'h-14 px-3.5',
          )}
        />
      </div>
      <p id={helperId} className={cn('text-muted-foreground', isCompact ? 'text-[11px]' : 'text-xs')}>
        Without the country code
      </p>
      {error && (
        <p id={errorId} role="alert" className={cn('font-medium text-destructive', isCompact ? 'text-xs' : 'text-sm')}>
          {error}
        </p>
      )}
    </div>
  );
}
