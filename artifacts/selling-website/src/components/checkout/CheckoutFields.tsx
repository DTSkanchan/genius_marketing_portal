import { useState } from 'react';
import { z } from 'zod';
import type { UseFormReturn } from 'react-hook-form';
import { useGetFormLookups, useGetFormStates, useGetFormCities, getGetFormLookupsQueryKey, getGetFormStatesQueryKey, getGetFormCitiesQueryKey, type AdminPackage } from '@workspace/api-client-react';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Building, ChevronDown, Mail, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatSlabLabel, formatSlabRange, offeredCycles, resolveSlabContext } from '@/lib/checkout/pricing';
import { PhoneField } from '@/components/PhoneField';
import { SearchableSelect } from '@/components/SearchableSelect';

export const checkoutSchema = z.object({
  companyName: z.string().trim().min(1, 'Company required').max(300),
  contactName: z.string().trim().min(1, 'Name required').max(200),
  email: z.string().trim().email('Valid email required').max(256),
  phone: z.string().trim().max(30),
  phoneCountryId: z.number().int().nullable(),
  gstin: z.string().trim().toUpperCase().refine(v => !v || /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v), 'Enter a valid 15-character GSTIN'),
  industryId: z.number().int().positive('Select an industry'),
  countryId: z.number().int().positive('Select a country'),
  stateId: z.number().int().positive('Select a state'),
  cityId: z.number().int().positive('Select a city'),
  packageId: z.number().int().positive('Select a package'),
  billingCycle: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  employeeCount: z.number({ invalid_type_error: 'Enter a whole employee count' }).int('Enter a whole employee count').min(1).max(1_000_000),
  couponCode: z.string().trim().max(50),
  password: z.string().min(8, 'Use 8–128 characters, including a letter and a digit').max(128).regex(/[A-Za-z]/, 'Include at least one letter').regex(/[0-9]/, 'Include at least one digit'),
  confirmPassword: z.string(),
}).refine(v => v.password === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });
export type CheckoutValues = z.infer<typeof checkoutSchema>;

export function CheckoutFields({ form, packages, onSubmit }: { form: UseFormReturn<CheckoutValues>; packages: AdminPackage[]; onSubmit: (data: CheckoutValues) => void }) {
  const [showPassword, setShowPassword] = useState(false);
  const lookups = useGetFormLookups({ query: { queryKey: getGetFormLookupsQueryKey(), retry: false } });
  const country = form.watch('countryId'), state = form.watch('stateId');
  const phoneCountryId = form.watch('phoneCountryId');
  const selectedPackageId = form.watch('packageId');
  const employeeCount = form.watch('employeeCount');
  const selectedPackage = packages.find(p => p.id === selectedPackageId);
  const employeeSlab = resolveSlabContext(selectedPackage, employeeCount);
  const states = useGetFormStates({ countryId: country }, { query: { queryKey: getGetFormStatesQueryKey({ countryId: country }), enabled: country > 0, retry: false } });
  const cities = useGetFormCities({ stateId: state }, { query: { queryKey: getGetFormCitiesQueryKey({ stateId: state }), enabled: state > 0, retry: false } });
  const text = (name: 'companyName' | 'contactName' | 'email' | 'gstin' | 'password' | 'confirmPassword', label: string, type = 'text') => (
    <FormField key={name} control={form.control} name={name} render={({ field }) => <FormItem>
      <FormLabel className="text-foreground font-semibold flex items-center gap-2">
        {name === 'companyName' ? <Building className="w-4 h-4" /> : name === 'contactName' ? <User className="w-4 h-4" /> : name === 'email' ? <Mail className="w-4 h-4" /> : null}
        {label}
      </FormLabel>
      <FormControl><Input {...field} type={type} maxLength={name.includes('assword') ? 128 : name === 'gstin' ? 15 : undefined}
        autoComplete={name.includes('assword') ? 'new-password' : name === 'email' ? 'email' : name === 'contactName' ? 'name' : name === 'companyName' ? 'organization' : 'off'} className="h-14 rounded-xl bg-muted border-border" /></FormControl>
      <FormMessage />
    </FormItem>} />
  );
  const searchableSelect = (
    name: 'countryId' | 'stateId' | 'cityId',
    label: string,
    options: { id: number; name: string }[],
    disabled = false,
  ) => {
    const cleanLabel = label.replace(' *', '').toLowerCase();
    return (
      <FormField
        key={name}
        control={form.control}
        name={name}
        render={({ field }) => (
          <FormItem>
            <FormLabel className="text-foreground font-semibold">{label}</FormLabel>
            <FormControl>
              <SearchableSelect
                ariaLabel={label.replace(' *', '')}
                value={options.some((o) => o.id === field.value) ? field.value : null}
                options={options.map((o) => ({ value: o.id, label: o.name }))}
                disabled={disabled}
                placeholder={`Select ${cleanLabel}`}
                searchPlaceholder={`Search ${cleanLabel}…`}
                emptyText={`No ${cleanLabel} found.`}
                testId={`select-${name}`}
                className="w-full h-14 rounded-xl bg-muted border border-border px-3 text-sm shadow-sm"
                onChange={(nextId) => {
                  field.onChange(nextId);
                  if (name === 'countryId') {
                    form.setValue('stateId', 0);
                    form.setValue('cityId', 0);
                  }
                  if (name === 'stateId') {
                    form.setValue('cityId', 0);
                  }
                }}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    );
  };
  const select = (name: 'industryId' | 'packageId' | 'billingCycle', label: string, options: { id: number; name: string }[], disabled = false) => (
    <FormField key={name} control={form.control} name={name} render={({ field }) => <FormItem>
      <FormLabel className="text-foreground font-semibold">{label}</FormLabel>
      <div className="relative">
        <FormControl><select {...field} value={options.some(o => o.id === field.value) ? String(field.value) : ''} disabled={disabled}
          className="flex w-full appearance-none items-center h-14 rounded-xl bg-muted border border-border px-3 pr-9 text-sm shadow-sm disabled:opacity-50"
          data-testid={`select-${name}`}
          onChange={event => {
          field.onChange(Number(event.target.value));
        }}>
          <option key="placeholder" value="" disabled>{`Select ${label.replace(' *', '').toLowerCase()}`}</option>
          {options.map(o => <option key={o.id} value={String(o.id)}>{o.name}</option>)}
        </select></FormControl>
        <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-5 h-4 w-4 opacity-50" />
      </div><FormMessage />
    </FormItem>} />
  );
  return <Form {...form}><form id="checkout-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
    <div className="grid md:grid-cols-2 gap-6">
      {text('contactName', 'Full Name *')}
      {text('companyName', 'Company *')}
      <div className="md:col-span-2">{text('email', 'Billing Email *', 'email')}</div>
      <div className="md:col-span-2">
        <FormField control={form.control} name="phone" render={({ field, fieldState }) => (
          <PhoneField
            optional
            value={field.value}
            countryId={phoneCountryId}
            onValueChange={v => { field.onChange(v); form.clearErrors('phone'); }}
            onCountryChange={id => { form.setValue('phoneCountryId', id); form.clearErrors('phone'); }}
            error={fieldState.error?.message}
          />
        )} />
      </div>
    </div>
    <div className="border-t border-border pt-8"><h4 className="font-display text-2xl font-bold mb-6">Tax Information</h4>{text('gstin', 'GSTIN (Optional)')}</div>
    <div className="border-t border-border pt-8"><h4 className="font-display text-2xl font-bold mb-6">Company Setup</h4>
      <div className="grid md:grid-cols-2 gap-6">
        {select('industryId', 'Industry *', lookups.data?.industries ?? [], !lookups.data)}
        {searchableSelect('countryId', 'Country *', lookups.data?.countries ?? [], !lookups.data)}
        {searchableSelect('stateId', 'State *', states.data ?? [], !country || states.isFetching)}
        {searchableSelect('cityId', 'City *', cities.data ?? [], !state || cities.isFetching)}
        {select('packageId', 'Package *', packages.map(p => ({ id: p.id, name: p.isCustom ? `${p.name} — Contact Sales` : p.name })))}
        {select('billingCycle', 'Billing cycle *', offeredCycles(packages).map(c => ({ id: c.id, name: c.name })))}
        <FormField control={form.control} name="employeeCount" render={({ field }) => <FormItem>
          <FormLabel>Employee Count *</FormLabel><FormControl><Input {...field} type="number" min={1} max={1000000} step={1}
            value={Number.isNaN(field.value) ? '' : field.value} onChange={e => field.onChange(e.target.valueAsNumber)} className="h-14 rounded-xl bg-muted border-border" /></FormControl>
          {selectedPackage && !selectedPackage.isCustom && employeeSlab.active && (
            <p className="text-xs text-muted-foreground" data-testid="checkout-employee-slab">
              Applies <strong>{formatSlabLabel(employeeSlab.active)}</strong> slab
              {employeeSlab.next
                ? ` · Next slab (${formatSlabRange(employeeSlab.next)}) starts at ${employeeSlab.next.minUsers.toLocaleString('en-IN')}`
                : employeeSlab.tiers.length > 1
                  ? ' · Highest standard slab'
                  : ''}
            </p>
          )}
          {selectedPackage && !selectedPackage.isCustom && !employeeSlab.active && employeeSlab.tiers.length > 0 && Number.isInteger(employeeCount) && employeeCount > 0 && (
            <p className="text-xs text-muted-foreground" data-testid="checkout-employee-slab">
              Standard slabs cover up to {employeeSlab.tiers[employeeSlab.tiers.length - 1].maxUsers.toLocaleString('en-IN')} employees.
            </p>
          )}
          <FormMessage />
        </FormItem>} />
      </div>
      {lookups.isLoading && <p role="status">Loading locations and industries…</p>}
      {([['Industries and countries', lookups], ['States', states], ['Cities', cities]] as const).map(([label, q]) => q.isError ? <p role="alert" key={label}>{label} could not be loaded. <button type="button" onClick={() => q.refetch()}>Retry</button></p> : null)}
      {country > 0 && states.isSuccess && !states.data.length && <p role="status">No states are available for this country. Contact support.</p>}
      {state > 0 && cities.isSuccess && !cities.data.length && <p role="status">No cities are available for this state. Contact support.</p>}
    </div>
    <div className="border-t border-border pt-8"><h4 className="font-display text-2xl font-bold mb-6">Portal Access</h4>
      <div className="grid md:grid-cols-2 gap-6">{text('password', 'Password *', showPassword ? 'text' : 'password')}{text('confirmPassword', 'Confirm Password *', showPassword ? 'text' : 'password')}</div>
      <Button type="button" variant="ghost" aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Hide password' : 'Show password'}</Button>
      <p className="text-sm text-muted-foreground">8–128 characters, including at least one letter and one digit.</p>
    </div>
  </form></Form>;
}
