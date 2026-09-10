import { AppLayout } from '@/components/layout/AppLayout';
import { useState } from 'react';
import { useCreateTrialRequest, useVerifyTrialOtp } from '@workspace/api-client-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Rocket, ShieldCheck, ArrowRight, CheckCircle, ExternalLink, Shield } from 'lucide-react';
import { Link } from 'wouter';
import { useTheme } from '@/components/ThemeProvider';
import { analyticsTheme, trackAnalyticsEvent } from '@/lib/tracking';

const signupSchema = z.object({
  email: z.string().email("Valid email required"),
  mobile: z.string().min(10, "Mobile required"),
  companyName: z.string().min(2, "Company required"),
  companySize: z.string().min(1, "Select size"),
  industry: z.string().min(1, "Select industry"),
});

const otpSchema = z.object({
  otp: z.string().length(6, "6-digit OTP required")
});

export default function Trial() {
  const [step, setStep] = useState(1);
  const [trialReqId, setTrialReqId] = useState<string | null>(null);
  const [sandboxUrl, setSandboxUrl] = useState<string | null>(null);

  const createTrial = useCreateTrialRequest();
  const verifyOtp = useVerifyTrialOtp();
  const { theme } = useTheme();

  const signupForm = useForm<z.infer<typeof signupSchema>>({
    resolver: zodResolver(signupSchema),
    defaultValues: { email: '', mobile: '', companyName: '', companySize: '', industry: '' }
  });

  const otpForm = useForm<z.infer<typeof otpSchema>>({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: '' }
  });

  const onSignupSubmit = (data: z.infer<typeof signupSchema>) => {
    createTrial.mutate({
      data: {
        ...data,
        modulesRequested: ['Core HR', 'Payroll'], // Default modules for trial
      }
    }, {
      onSuccess: (res) => {
        trackAnalyticsEvent('trial_requested', {
          theme: analyticsTheme(theme),
          location: 'trial_form',
          company_size: data.companySize,
          industry: data.industry,
        });
        setTrialReqId(res.trialRequestId);
        setStep(2);
      }
    });
  };

  const onOtpSubmit = (data: z.infer<typeof otpSchema>) => {
    if (!trialReqId) return;
    verifyOtp.mutate({
      data: {
        trialRequestId: trialReqId,
        otp: data.otp
      }
    }, {
      onSuccess: (res) => {
        if (res.verified) {
          trackAnalyticsEvent('trial_activated', {
            theme: analyticsTheme(theme),
            location: 'trial_verification',
          });
          setSandboxUrl(res.sandboxUrl || 'https://sandbox.geniuspayhr.com/t/' + trialReqId);
          setStep(3);
        } else {
          otpForm.setError('otp', { message: 'Invalid OTP' });
        }
      }
    });
  };

  return (
    <AppLayout>
      <div className="flex min-h-[calc(100vh-80px)] bg-slate-50">
        {/* Left side info */}
        <div className="hidden lg:flex w-[45%] bg-[var(--color-navy)] text-white flex-col justify-between p-12 relative overflow-hidden">
          <div className="absolute inset-0 bg-dot-pattern opacity-10 pointer-events-none" />
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-br from-[var(--color-core-hr)]/40 to-transparent rounded-full blur-[80px] -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-to-tr from-[var(--color-compliance)]/30 to-transparent rounded-full blur-[80px] translate-y-1/3 -translate-x-1/4" />
          
          <div className="relative z-10">
            <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mb-8 backdrop-blur-md border border-white/20">
              <Rocket className="w-8 h-8 text-[var(--color-highlight)]" />
            </div>
            <div className="text-sm font-bold tracking-wider text-[var(--color-highlight)] uppercase mb-4">14-Day Free Trial</div>
            <h2 className="font-display text-4xl xl:text-5xl font-bold mb-8 leading-tight">
              Experience the future of <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-highlight)] to-orange-400">HR & Payroll</span>
            </h2>
            <ul className="space-y-8">
              <li className="flex gap-4">
                <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center shrink-0">
                  <CheckCircle className="w-5 h-5 text-green-400" />
                </div>
                <div>
                  <h4 className="font-bold text-lg">Full access</h4>
                  <p className="text-slate-400 text-sm mt-1 leading-relaxed">Explore all premium features without restrictions. No features held back.</p>
                </div>
              </li>
              <li className="flex gap-4">
                <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center shrink-0">
                  <Shield className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <h4 className="font-bold text-lg">No credit card required</h4>
                  <p className="text-slate-400 text-sm mt-1 leading-relaxed">Setup takes minutes. Upgrade only when you're completely ready.</p>
                </div>
              </li>
              <li className="flex gap-4">
                <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center shrink-0">
                  <Rocket className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <h4 className="font-bold text-lg">Instant Sandbox</h4>
                  <p className="text-slate-400 text-sm mt-1 leading-relaxed">Test safely with mock data or invite your team to evaluate.</p>
                </div>
              </li>
            </ul>
          </div>
          <div className="relative z-10 pt-10 border-t border-white/10 mt-12">
            <div className="flex gap-1 text-amber-400 mb-4">
              {[1,2,3,4,5].map(i => <ShieldCheck key={i} className="fill-current w-4 h-4" />)}
            </div>
            <p className="text-sm text-slate-300 italic mb-4">"GeniusPayHR completely transformed our payroll process in just two weeks. We haven't looked back."</p>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-slate-700"></div>
              <p className="text-xs font-bold text-white">— HR Director, Tech Solutions Inc.</p>
            </div>
          </div>
        </div>

        {/* Right side form */}
        <div className="flex-1 flex flex-col justify-center p-6 sm:p-12 lg:p-20 bg-white shadow-[-20px_0_40px_-20px_rgba(0,0,0,0.05)] relative z-20">
          <div className="max-w-md w-full mx-auto">
            {step === 1 && (
              <div className="animate-in fade-in slide-in-from-bottom-4">
                <h3 className="font-display text-3xl font-bold mb-2 text-slate-800">Create your account</h3>
                <p className="text-slate-500 mb-8">Enter your details to generate your secure sandbox.</p>
                
                <Form {...signupForm}>
                  <form onSubmit={signupForm.handleSubmit(onSignupSubmit)} className="space-y-5">
                    <FormField control={signupForm.control} name="companyName" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-slate-700">Company Name <span className="text-red-500">*</span></FormLabel>
                        <FormControl><Input className="h-12 bg-slate-50 border-slate-200" placeholder="Acme Corp" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <div className="grid grid-cols-2 gap-4">
                      <FormField control={signupForm.control} name="companySize" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-slate-700">Company Size <span className="text-red-500">*</span></FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger className="h-12 bg-slate-50 border-slate-200"><SelectValue placeholder="Select..." /></SelectTrigger></FormControl>
                            <SelectContent>
                              <SelectItem value="1-50">1-50 employees</SelectItem>
                              <SelectItem value="51-200">51-200 employees</SelectItem>
                              <SelectItem value="201-500">201-500 employees</SelectItem>
                              <SelectItem value="500+">500+ employees</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={signupForm.control} name="industry" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-slate-700">Industry <span className="text-red-500">*</span></FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger className="h-12 bg-slate-50 border-slate-200"><SelectValue placeholder="Select..." /></SelectTrigger></FormControl>
                            <SelectContent>
                              <SelectItem value="IT">IT / Tech</SelectItem>
                              <SelectItem value="Manufacturing">Manufacturing</SelectItem>
                              <SelectItem value="Retail">Retail</SelectItem>
                              <SelectItem value="Other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>
                    <FormField control={signupForm.control} name="email" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-slate-700">Work Email <span className="text-red-500">*</span></FormLabel>
                        <FormControl><Input className="h-12 bg-slate-50 border-slate-200" type="email" placeholder="you@company.com" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={signupForm.control} name="mobile" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-slate-700">Mobile Number <span className="text-red-500">*</span></FormLabel>
                        <FormControl><Input className="h-12 bg-slate-50 border-slate-200" placeholder="+91..." {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    
                    <Button type="submit" className="w-full h-14 rounded-full text-base font-bold mt-4 bg-[var(--color-core-hr)] hover:bg-[var(--color-core-hr)]/90 text-white border-0" disabled={createTrial.isPending}>
                      {createTrial.isPending ? "Creating..." : "Continue"} <ArrowRight className="ml-2 w-5 h-5" />
                    </Button>
                    <p className="text-center text-xs text-slate-500 pt-4">
                      By continuing, you agree to our <Link href="/terms" className="underline hover:text-[var(--color-core-hr)]">Terms</Link> and <Link href="/privacy" className="underline hover:text-[var(--color-core-hr)]">Privacy Policy</Link>.
                    </p>
                  </form>
                </Form>
              </div>
            )}

            {step === 2 && (
              <div className="animate-in fade-in slide-in-from-right-8">
                <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mb-8 border border-blue-100">
                  <ShieldCheck className="w-8 h-8 text-blue-600" />
                </div>
                <h3 className="font-display text-3xl font-bold mb-2 text-slate-800">Verify your mobile</h3>
                <p className="text-slate-500 mb-8 leading-relaxed">We've sent a 6-digit OTP to your mobile number. <br/><span className="inline-block mt-2 text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded border border-amber-200">(Hint: Use 123456)</span></p>
                
                <Form {...otpForm}>
                  <form onSubmit={otpForm.handleSubmit(onOtpSubmit)} className="space-y-8">
                    <FormField control={otpForm.control} name="otp" render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input 
                            {...field} 
                            maxLength={6}
                            className="text-center text-3xl tracking-[0.5em] font-display h-20 bg-slate-50 border-slate-200" 
                            placeholder="------" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <Button type="submit" className="w-full h-14 rounded-full text-base font-bold bg-[var(--color-core-hr)] hover:bg-[var(--color-core-hr)]/90 text-white border-0" disabled={verifyOtp.isPending}>
                      {verifyOtp.isPending ? "Verifying..." : "Verify & Provision"}
                    </Button>
                  </form>
                </Form>
              </div>
            )}

            {step === 3 && (
              <div className="animate-in zoom-in-95 text-center">
                <div className="w-24 h-24 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-8 border border-green-100 relative">
                  <div className="absolute inset-0 border-4 border-green-100 rounded-full animate-ping opacity-50"></div>
                  <CheckCircle className="w-12 h-12 text-green-500 relative z-10" />
                </div>
                <h3 className="font-display text-3xl font-bold mb-4 text-slate-800">Sandbox Ready!</h3>
                <p className="text-slate-500 mb-8 text-lg">Your trial environment has been successfully provisioned. You can now access your sandbox.</p>
                
                <div className="bg-slate-50 border border-slate-100 p-8 rounded-3xl mb-8">
                  <div className="text-sm font-bold text-slate-600 uppercase tracking-wider mb-4">Sandbox URL</div>
                  <div className="font-mono bg-white border border-slate-200 p-4 rounded-xl text-sm mb-6 break-all shadow-sm text-slate-700">
                    {sandboxUrl}
                  </div>
                  <a href={sandboxUrl || '#'} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center w-full bg-[var(--color-core-hr)] text-white h-14 rounded-full font-bold hover:bg-[var(--color-core-hr)]/90 transition-colors shadow-lg shadow-[var(--color-core-hr)]/20">
                    Open Sandbox <ExternalLink className="ml-2 w-5 h-5" />
                  </a>
                </div>
                
                <p className="text-sm text-slate-500">Check your email for login credentials and onboarding guides.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
