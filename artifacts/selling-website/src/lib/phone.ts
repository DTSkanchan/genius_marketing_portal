import type { AdminCountry } from '@workspace/api-client-react';

export function normalizeDialCode(phoneCode: string): string {
  const cleaned = phoneCode.trim().replace(/\s+/g, '');
  return cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
}

export function isIndiaCountry(country: Pick<AdminCountry, 'name' | 'code' | 'phoneCode'> | null | undefined): boolean {
  if (!country) return false;
  return (
    country.name.trim().toLowerCase() === 'india' ||
    country.code?.trim().toUpperCase() === 'IN' ||
    normalizeDialCode(country.phoneCode) === '+91'
  );
}

export function sortCountriesWithIndiaFirst(countries: AdminCountry[] | undefined): AdminCountry[] {
  if (!countries?.length) return [];
  const valid = countries.filter(c => typeof c.phoneCode === 'string' && c.phoneCode.trim().length > 0);
  return [...valid].sort((a, b) => {
    const aIndia = isIndiaCountry(a);
    const bIndia = isIndiaCountry(b);
    if (aIndia && !bIndia) return -1;
    if (!aIndia && bIndia) return 1;
    return a.name.localeCompare(b.name);
  });
}

export function findDefaultIndiaId(countries: AdminCountry[]): number | null {
  const india = countries.find(c => c.name.trim().toLowerCase() === 'india' || c.code?.trim().toUpperCase() === 'IN')
    ?? countries.find(c => isIndiaCountry(c));
  return india?.id ?? countries[0]?.id ?? null;
}

export function formatCountryOption(country: AdminCountry): string {
  return `${country.name} (${normalizeDialCode(country.phoneCode)})`;
}

/**
 * Strips spaces and a leading `+` as the user types or pastes.
 * If the value starts with `+` and matches a known country dial code (longest match first),
 * selects that country and keeps only the national part.
 */
export function processPhoneInput(
  raw: string,
  countries: AdminCountry[],
  currentCountryId: number | null,
): { value: string; countryId: number | null } {
  const leading = raw.trimStart();
  if (leading.startsWith('+')) {
    const compact = leading.replace(/\s+/g, '');
    const withDial = countries
      .map(c => ({ country: c, dial: normalizeDialCode(c.phoneCode) }))
      .sort((a, b) => {
        if (b.dial.length !== a.dial.length) return b.dial.length - a.dial.length;
        if (a.country.id === currentCountryId) return -1;
        if (b.country.id === currentCountryId) return 1;
        if (isIndiaCountry(a.country)) return -1;
        if (isIndiaCountry(b.country)) return 1;
        return a.country.name.localeCompare(b.country.name);
      });

    for (const { country, dial } of withDial) {
      if (compact.startsWith(dial)) {
        const rest = compact.slice(dial.length).replace(/^[\s\-]+/, '').replace(/\s+/g, '').replace(/^\++/, '');
        return { value: rest, countryId: country.id };
      }
    }
    return {
      value: compact.replace(/^\++/, ''),
      countryId: currentCountryId,
    };
  }

  return {
    value: raw.replace(/\s+/g, '').replace(/^\++/, ''),
    countryId: currentCountryId,
  };
}

export function validateNationalPhone(
  value: string,
  country: AdminCountry | null | undefined,
  options?: { optional?: boolean },
): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return options?.optional ? null : 'Enter a mobile number.';
  }
  if (!country) {
    return 'Select a country code for the phone number.';
  }
  if (trimmed.includes('+') || !/^[0-9\s\-()]+$/.test(trimmed) || trimmed.length > 30) {
    return 'Enter the mobile number without the country code.';
  }
  const digits = trimmed.replace(/\D/g, '');
  if (isIndiaCountry(country)) {
    if (!/^[6-9]\d{9}$/.test(digits)) {
      return 'Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.';
    }
  } else if (digits.length < 7 || digits.length > 15) {
    return 'Enter a valid mobile number (7 to 15 digits).';
  }
  return null;
}

export function extractPhoneServerError(error: unknown): string | null {
  const fields = (error as { data?: { fields?: Record<string, string> } })?.data?.fields;
  if (!fields || typeof fields !== 'object') return null;
  for (const [key, msg] of Object.entries(fields)) {
    const lower = key.toLowerCase();
    if ((lower === 'phone' || lower === 'mobile' || lower === 'phonecountryid') && msg) {
      return msg;
    }
  }
  return null;
}

export function formatInternationalPhone(phoneCode: string | null | undefined, national: string): string {
  const trimmed = national.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('+')) return trimmed;
  const code = phoneCode?.trim();
  if (!code) return trimmed;
  return `${normalizeDialCode(code)} ${trimmed}`;
}
