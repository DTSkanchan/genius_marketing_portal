import { useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { useGetFormLookups } from '@workspace/api-client-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Rocket, ShieldCheck, ArrowRight, CheckCircle, ExternalLink, Shield, Lock, Layers } from 'lucide-react';
import { Link } from 'wouter';
import { useTrialRequest } from '@/lib/useTrialRequest';
import { PhoneField, usePhoneCountries } from '@/components/PhoneField';
import { validateNationalPhone } from '@/lib/phone';

const signupSchema = z.object({
  contactName: z.string().trim().min(1, "Contact name required").max(100),
  email: z.string().email("Valid email required"),
  mobile: z.string().trim(),
  companyName: z.string().min(2, "Company required"),
  companySize: z.string().regex(/^\d+$/, "Enter employee count").refine(v => Number(v) >= 1 && Number(v) <= 1000000, "Enter 1 to 1,000,000 employees"),
  industry: z.string().min(1, "Select industry"),
});

const otpSchema = z.object({
  otp: z.string().regex(/^\d{6}$/, "6-digit OTP required")
});

export default function Trial() {
  const trial = useTrialRequest();
  const { step } = trial;
  const lookups = useGetFormLookups();
  const { countries, defaultIndiaId } = usePhoneCountries();
  const [phoneCountryId, setPhoneCountryId] = useState<number | null>(null);

  const signupForm = useForm<z.infer<typeof signupSchema>>({
    resolver: zodResolver(signupSchema),
    defaultValues: { contactName: '', email: '', mobile: '', companyName: '', companySize: '', industry: '' }
  });

  const otpForm = useForm<z.infer<typeof otpSchema>>({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: '' }
  });

  const onSignupSubmit = (data: z.infer<typeof signupSchema>) => {
    const resolvedCountryId = phoneCountryId ?? defaultIndiaId;
    const country = countries.find(c => c.id === resolvedCountryId);
    const phoneErr = validateNationalPhone(data.mobile, country);
    if (phoneErr || !country) {
      signupForm.setError('mobile', { message: phoneErr ?? 'Select a country code for the phone number.' });
      return;
    }
    return trial.signup({ ...data, phoneCountryId: country.id, phoneCode: country.phoneCode });
  };
  const onOtpSubmit = (data: z.infer<typeof otpSchema>) => trial.verify(data.otp);

  return (
    <AppLayout>
      <div className="flex min-h-[calc(100vh-80px)] bg-muted">

        {/* Left Side: immersive value prop */}
        <div className="hidden lg:flex w-[45%] xl:w-1/2 bg-[var(--color-navy)] text-white flex-col justify-between p-12 xl:p-20 relative overflow-hidden">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPgo8cmVjdCB3aWR0aD0iOCIgaGVpZ2h0PSI4IiBmaWxsPSJub25lIi8+CjxjaXJjbGUgY3g9IjEiIGN5PSIxIiByPSIxIiBmaWxsPSJ3aGl0ZSIvPgo8L3N2Zz4=')] opacity-20 pointer-events-none" />
          <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-gradient-to-br from-[var(--color-highlight)]/30 via-orange-500/10 to-transparent rounded-full blur-[120px] -translate-y-1/2 translate-x-1/2 pointer-events-none" />

          <div className="absolute bottom-0 right-0 w-[120%] h-full opacity-15 pointer-events-none mix-blend-overlay" style={{ backgroundImage: "url('/assets/human-india-hero.webp')", backgroundSize: "cover", backgroundPosition: "right center", maskImage: "radial-gradient(ellipse at bottom right, black 20%, transparent 70%)", WebkitMaskImage: "radial-gradient(ellipse at bottom right, black 20%, transparent 70%)" }} />

          <div className="relative z-10">
            <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mb-8 backdrop-blur-md border border-white/20 shadow-xl">
              <Rocket className="w-8 h-8 text-[var(--color-highlight)]" />
            </div>

            <h2 className="font-display text-5xl xl:text-6xl font-extrabold mb-8 leading-[1.1]">
              Your 14-day free <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-highlight)] to-orange-400">sandbox environment</span>
            </h2>

            <p className="text-slate-300 text-lg xl:text-xl max-w-md mb-16 leading-relaxed">
              Request a trial for your team. After mobile verification, our team will review your request and arrange setup.
            </p>

            <div className="grid gap-8">
              <div className="flex gap-5">
                <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center shrink-0 border border-white/10">
                  <Layers className="w-6 h-6 text-[var(--color-recruitment)]" />
                </div>
                <div>
                  <h4 className="font-bold text-xl mb-1">Full premium access</h4>
                  <p className="text-muted-foreground text-sm leading-relaxed">Test every enterprise feature. We don't gate functionality during trials.</p>
                </div>
              </div>
              <div className="flex gap-5">
                <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center shrink-0 border border-white/10">
                  <Lock className="w-6 h-6 text-[var(--color-attendance)]" />
                </div>
                <div>
                  <h4 className="font-bold text-xl mb-1">No credit card required</h4>
                  <p className="text-muted-foreground text-sm leading-relaxed">Zero risk setup. We'll automatically pause your sandbox when the trial ends.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 pt-12 border-t border-white/10 mt-12 bg-white/5 p-6 rounded-3xl backdrop-blur-sm border border-white/10">
            <div className="flex gap-1 text-[var(--color-compliance)] mb-4">
              {[1,2,3,4,5].map(i => <ShieldCheck key={i} className="fill-current w-5 h-5" />)}
            </div>
            <p className="text-base text-slate-200 italic mb-6 font-medium">"The sandbox gave our finance team the confidence to switch. We ran a parallel payroll in the trial and it matched to the rupee."</p>
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center font-bold text-sm border-2 border-slate-600">SM</div>
              <div>
                <p className="text-sm font-bold text-white">Sanjay Menon</p>
                <p className="text-xs text-muted-foreground">CFO, InnovateTech</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Form */}
        <div className="flex-1 flex flex-col justify-center p-6 sm:p-12 xl:p-24 bg-card shadow-[-20px_0_40px_-20px_rgba(0,0,0,0.1)] relative z-20 overflow-y-auto">
          <div className="max-w-xl w-full mx-auto">
            {step === 1 && (
              <div className="animate-in fade-in slide-in-from-bottom-8 duration-500">
                <h3 className="font-display text-4xl font-extrabold mb-4 text-foreground">Request your free trial</h3>
                <p className="text-muted-foreground mb-10 text-lg">Enter your organization details. Our team will arrange setup after mobile verification and review.</p>

                <Form {...signupForm}>
                  <form onSubmit={signupForm.handleSubmit(onSignupSubmit)} className="space-y-6">
                    <FormField control={signupForm.control} name="contactName" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-foreground font-semibold">Contact Name *</FormLabel>
                        <FormControl><Input className="h-14 rounded-xl bg-muted border-border" autoComplete="name" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={signupForm.control} name="companyName" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-foreground font-semibold">Company Name *</FormLabel>
                        <FormControl><Input className="h-14 rounded-xl bg-muted border-border" placeholder="Acme Corp" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <FormField control={signupForm.control} name="companySize" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-foreground font-semibold">Employee count *</FormLabel>
                          <FormControl><Input type="number" min={1} max={1000000} inputMode="numeric" className="h-14 rounded-xl bg-muted border-border" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={signupForm.control} name="industry" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-foreground font-semibold">Industry *</FormLabel>
                          <FormControl>
                            <select {...field} disabled={lookups.isLoading || lookups.isError} className="w-full h-14 px-3 py-2 text-sm rounded-xl bg-muted border border-border">
                              <option value="" disabled>{lookups.isLoading ? 'Loading industries…' : 'Select...'}</option>
                              {(lookups.data?.industries ?? []).map(industry => <option key={industry.id} value={String(industry.id)}>{industry.name}</option>)}
                            </select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>

                    <FormField control={signupForm.control} name="email" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-foreground font-semibold">Work Email *</FormLabel>
                        <FormControl><Input className="h-14 rounded-xl bg-muted border-border" type="email" placeholder="you@company.com" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={signupForm.control} name="mobile" render={({ field, fieldState }) => (
                      <PhoneField
                        name="mobile"
                        value={field.value}
                        countryId={phoneCountryId}
                        onValueChange={v => { field.onChange(v); signupForm.clearErrors('mobile'); trial.clearPhoneError(); }}
                        onCountryChange={id => { setPhoneCountryId(id); signupForm.clearErrors('mobile'); trial.clearPhoneError(); }}
                        error={fieldState.error?.message ?? trial.phoneError}
                        disabled={trial.busy}
                      />
                    )} />

                    {lookups.isError && <p role="alert">Industries could not be loaded. <button type="button" className="underline" onClick={() => lookups.refetch()}>Retry</button></p>}
                    {trial.error && <p role="alert">{trial.error}</p>}
                    <Button type="submit" className="w-full h-16 rounded-2xl text-lg font-bold mt-8 bg-slate-900 dark:bg-white text-white dark:text-foreground shadow-xl hover:-translate-y-0.5 transition-transform" disabled={trial.busy || lookups.isLoading || lookups.isError}>
                      {trial.busy ? "Submitting..." : "Request Free Trial"} <ArrowRight className="ml-2 w-5 h-5" />
                    </Button>
                    <p className="text-center text-sm text-muted-foreground pt-4">
                      By continuing, you agree to our <Link href="/terms" className="underline font-medium hover:text-[var(--color-core-hr)]">Terms of Service</Link>.
                    </p>
                  </form>
                </Form>
              </div>
            )}

            {step === 2 && (
              <div className="animate-in fade-in slide-in-from-right-12 duration-500">
                <div className="w-20 h-20 bg-[var(--color-recruitment)]/10 rounded-3xl flex items-center justify-center mb-10 border border-[var(--color-recruitment)]/20">
                  <ShieldCheck className="w-10 h-10 text-[var(--color-recruitment)]" />
                </div>
                <h3 className="font-display text-4xl font-extrabold mb-4 text-foreground">Security Check</h3>
                <p className="text-muted-foreground mb-10 text-lg leading-relaxed">
                  Enter the 6-digit OTP sent to {trial.displayMobile || 'your mobile'}. Codes are valid for 5 minutes.
                </p>

                <Form {...otpForm}>
                  <form onSubmit={otpForm.handleSubmit(onOtpSubmit)} className="space-y-8">
                    <FormField control={otpForm.control} name="otp" render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            {...field}
                            maxLength={6}
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            className="text-center text-4xl tracking-[0.5em] font-display h-24 rounded-2xl bg-muted border-border shadow-inner"
                            placeholder="------"
                          />
                        </FormControl>
                        <FormMessage className="text-center text-lg mt-2" />
                      </FormItem>
                    )} />
                    {trial.error && <p role="alert">{trial.error}</p>}
                    {trial.notice && <p role="status">{trial.notice}</p>}
                    <p role="status">{trial.validity > 0 ? `Code expires in ${Math.floor(trial.validity / 60)}:${String(trial.validity % 60).padStart(2, '0')}` : 'The OTP expired. Request another.'}</p>
                    <Button type="submit" className="w-full h-16 rounded-2xl text-lg font-bold bg-[var(--color-core-hr)] hover:bg-[var(--color-core-hr)]/90 text-white border-0 shadow-xl shadow-[var(--color-core-hr)]/25" disabled={trial.busy || !trial.validity}>
                      {trial.busy ? "Verifying..." : "Verify OTP"}
                    </Button>
                    <Button type="button" variant="outline" className="w-full" disabled={trial.busy || trial.cooldown > 0} onClick={async () => { if (await trial.resend()) otpForm.reset(); }}>
                      {trial.cooldown > 0 ? `Resend in ${trial.cooldown}s` : 'Resend code'}
                    </Button>
                    <p className="text-sm text-muted-foreground">{trial.resendsLeft} of 3 resends remaining this hour.</p>
                  </form>
                </Form>
              </div>
            )}

            {step === 3 && (
              <div className="animate-in zoom-in-95 duration-500 text-center">
                <div className="w-32 h-32 bg-[var(--color-attendance)]/10 rounded-full flex items-center justify-center mx-auto mb-10 border border-[var(--color-attendance)]/20 relative">
                  <div className="absolute inset-0 border-4 border-green-100 dark:border-green-800 rounded-full animate-ping opacity-50 duration-1000"></div>
                  <CheckCircle className="w-16 h-16 text-[var(--color-attendance)] relative z-10" />
                </div>
                <h3 className="font-display text-4xl md:text-5xl font-extrabold mb-6 text-foreground">Pending BD Review</h3>
                <p className="text-muted-foreground mb-12 text-xl max-w-md mx-auto">
                  Thanks. Our team will set up your trial shortly.
                </p>

                <div className="bg-muted border border-border p-10 rounded-3xl mb-10 shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--color-core-hr)]/10 rounded-bl-full pointer-events-none" />

                  <p>Your mobile has been verified. Trial setup will be arranged by our team after review.</p>
                </div>

              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
