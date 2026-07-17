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
import { Rocket, ShieldCheck, ArrowRight, CheckCircle, ExternalLink } from 'lucide-react';
import { Link } from 'wouter';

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
      <div className="flex min-h-[calc(100vh-80px)] bg-background">
        {/* Left side info */}
        <div className="hidden lg:flex w-1/3 bg-primary text-primary-foreground flex-col justify-between p-12 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
          <div className="relative z-10">
            <Rocket className="w-12 h-12 mb-8 text-white/80" />
            <h2 className="font-display text-4xl font-bold mb-6">Start your 14-day free trial</h2>
            <ul className="space-y-6">
              <li className="flex gap-4">
                <ShieldCheck className="w-6 h-6 shrink-0 text-success" />
                <div>
                  <h4 className="font-bold">Full access</h4>
                  <p className="text-white/70 text-sm mt-1">Explore all premium features without restrictions.</p>
                </div>
              </li>
              <li className="flex gap-4">
                <ShieldCheck className="w-6 h-6 shrink-0 text-success" />
                <div>
                  <h4 className="font-bold">No credit card required</h4>
                  <p className="text-white/70 text-sm mt-1">Setup takes minutes. Upgrade only when you're ready.</p>
                </div>
              </li>
              <li className="flex gap-4">
                <ShieldCheck className="w-6 h-6 shrink-0 text-success" />
                <div>
                  <h4 className="font-bold">Sandbox environment</h4>
                  <p className="text-white/70 text-sm mt-1">Test safely with mock data before rolling out.</p>
                </div>
              </li>
            </ul>
          </div>
          <div className="relative z-10 pt-12 border-t border-white/20 mt-12">
            <p className="text-sm text-white/70">"GeniusPayHR completely transformed our payroll process in just two weeks."</p>
            <p className="text-xs font-bold mt-2">— HR Director, Tech Solutions Inc.</p>
          </div>
        </div>

        {/* Right side form */}
        <div className="flex-1 flex flex-col justify-center p-8 md:p-16 lg:p-24">
          <div className="max-w-md w-full mx-auto">
            {step === 1 && (
              <div className="animate-in fade-in slide-in-from-bottom-4">
                <h3 className="font-display text-3xl font-bold mb-2">Create your account</h3>
                <p className="text-muted-foreground mb-8">Enter your details to generate your secure sandbox.</p>
                
                <Form {...signupForm}>
                  <form onSubmit={signupForm.handleSubmit(onSignupSubmit)} className="space-y-5">
                    <FormField control={signupForm.control} name="companyName" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company Name *</FormLabel>
                        <FormControl><Input placeholder="Acme Corp" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <div className="grid grid-cols-2 gap-4">
                      <FormField control={signupForm.control} name="companySize" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Company Size *</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger></FormControl>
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
                          <FormLabel>Industry *</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger></FormControl>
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
                        <FormLabel>Work Email *</FormLabel>
                        <FormControl><Input type="email" placeholder="you@company.com" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={signupForm.control} name="mobile" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Mobile Number *</FormLabel>
                        <FormControl><Input placeholder="+91..." {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    
                    <Button type="submit" className="w-full h-12 text-base mt-4" disabled={createTrial.isPending}>
                      {createTrial.isPending ? "Creating..." : "Continue"} <ArrowRight className="ml-2 w-4 h-4" />
                    </Button>
                    <p className="text-center text-xs text-muted-foreground pt-4">
                      By continuing, you agree to our <Link href="/terms" className="underline">Terms</Link> and <Link href="/privacy" className="underline">Privacy Policy</Link>.
                    </p>
                  </form>
                </Form>
              </div>
            )}

            {step === 2 && (
              <div className="animate-in fade-in slide-in-from-right-8">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-6">
                  <ShieldCheck className="w-8 h-8 text-primary" />
                </div>
                <h3 className="font-display text-3xl font-bold mb-2">Verify your mobile</h3>
                <p className="text-muted-foreground mb-8">We've sent a 6-digit OTP to your mobile number. <br/><span className="text-xs font-medium text-primary bg-primary/10 px-2 py-1 rounded">(Hint: Use 123456)</span></p>
                
                <Form {...otpForm}>
                  <form onSubmit={otpForm.handleSubmit(onOtpSubmit)} className="space-y-6">
                    <FormField control={otpForm.control} name="otp" render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input 
                            {...field} 
                            maxLength={6}
                            className="text-center text-2xl tracking-[0.5em] font-display h-16" 
                            placeholder="------" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <Button type="submit" className="w-full h-12 text-base" disabled={verifyOtp.isPending}>
                      {verifyOtp.isPending ? "Verifying..." : "Verify & Provision"}
                    </Button>
                  </form>
                </Form>
              </div>
            )}

            {step === 3 && (
              <div className="animate-in fade-in slide-in-from-bottom-4 text-center">
                <div className="w-24 h-24 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-6">
                  <CheckCircle className="w-12 h-12 text-success" />
                </div>
                <h3 className="font-display text-3xl font-bold mb-4">Sandbox Ready!</h3>
                <p className="text-muted-foreground mb-8">Your trial environment has been successfully provisioned. You can now access your sandbox.</p>
                
                <div className="bg-muted p-6 rounded-2xl mb-8">
                  <div className="text-sm text-muted-foreground mb-2">Sandbox URL</div>
                  <div className="font-mono bg-background border border-border p-3 rounded-lg text-sm mb-4 break-all">
                    {sandboxUrl}
                  </div>
                  <a href={sandboxUrl || '#'} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center w-full bg-primary text-primary-foreground h-12 rounded-lg font-medium hover:bg-primary/90 transition-colors">
                    Open Sandbox <ExternalLink className="ml-2 w-4 h-4" />
                  </a>
                </div>
                
                <p className="text-sm text-muted-foreground">Check your email for login credentials and onboarding guides.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
