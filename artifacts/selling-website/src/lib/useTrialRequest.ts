import { useEffect, useState } from 'react';
import { useCreateLead, useCreateTrialRequest, useVerifyTrialOtp, useResendTrialOtp } from '@workspace/api-client-react';
import { leadAttribution, publicFormError } from './public-forms';
import { extractPhoneServerError, formatInternationalPhone } from './phone';
import { trackAnalyticsEvent } from './tracking';

export type TrialDetails = {
  contactName: string; companyName: string; email: string; mobile: string;
  phoneCountryId: number; phoneCode?: string;
  companySize: string; industry: string;
};
export const OTP_VALID_MS = 300_000;
export const OTP_COOLDOWN_MS = 30_000;
export const secondsLeft = (until: number, now: number) => Math.max(0, Math.ceil((until - now) / 1000));

export function useTrialRequest() {
  const lead = useCreateLead(), create = useCreateTrialRequest(), verifyOtp = useVerifyTrialOtp(), resendOtp = useResendTrialOtp();
  const [step, setStep] = useState(1), [requestId, setRequestId] = useState('');
  const [displayMobile, setDisplayMobile] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [phoneError, setPhoneError] = useState<string | null>(null), [notice, setNotice] = useState('');
  const [now, setNow] = useState(Date.now), [expiresAt, setExpiresAt] = useState(0), [resendAt, setResendAt] = useState(0);
  const [resends, setResends] = useState<number[]>([]);
  useEffect(() => {
    if (step !== 2) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [step]);
  const recent = resends.filter(t => t > now - 3_600_000);
  const cooldown = secondsLeft(Math.max(resendAt, recent.length >= 3 ? recent[0] + 3_600_000 : 0), now);
  const validity = secondsLeft(expiresAt, now);
  function sent() {
    const time = Date.now();
    setNow(time); setExpiresAt(time + OTP_VALID_MS); setResendAt(time + OTP_COOLDOWN_MS);
  }
  function failed(e: unknown) {
    const pErr = extractPhoneServerError(e);
    if (pErr && step === 1) {
      setPhoneError(pErr);
      setError('');
    } else {
      setError(publicFormError(e));
    }
    const response = e as { data?: { code?: string }; headers?: Headers; status?: number };
    if (response.data?.code === 'OTP_EXPIRED') setExpiresAt(Date.now());
    if (response.status === 429) {
      const header = response.headers?.get('Retry-After');
      const seconds = header && /^\d+$/.test(header) ? Number(header) : 30;
      setResendAt(Date.now() + seconds * 1000);
    }
  }
  async function signup(data: TrialDetails) {
    if (busy) return;
    setBusy(true); setError(''); setPhoneError(null); setNotice('');
    try {
      const contact = await lead.mutateAsync({ data: {
        ...leadAttribution(), company: data.companyName.trim(), contactName: data.contactName.trim(),
        email: data.email.trim(), phone: data.mobile.trim(), phoneCountryId: data.phoneCountryId,
        industryId: Number(data.industry),
        employeeCount: Number(data.companySize), entryPoint: 'Free trial', interest: 'Core HR, Payroll',
      } });
      const result = await create.mutateAsync({ data: {
        leadId: contact.leadId, companyName: data.companyName.trim(), email: data.email.trim(),
        mobile: data.mobile.trim(), phoneCountryId: data.phoneCountryId,
        companySize: Number(data.companySize), industryId: Number(data.industry), modulesRequested: 'Core HR, Payroll', trialDays: 14,
      } });
      setRequestId(result.trialRequestId);
      setDisplayMobile(formatInternationalPhone(result.phoneCode ?? data.phoneCode, result.mobile ?? data.mobile));
      sent(); setStep(2);
      trackAnalyticsEvent('trial_requested', { location: 'trial_form' });
    } catch (e) { failed(e); } finally { setBusy(false); }
  }
  async function verify(otp: string) {
    if (busy || !requestId) return;
    setNotice(''); setError('');
    if (Date.now() >= expiresAt) { setError('The OTP expired. Request another.'); return; }
    setBusy(true);
    try {
      const result = await verifyOtp.mutateAsync({ data: { trialRequestId: requestId, otp } });
      if (result.verified) { setStep(3); trackAnalyticsEvent('trial_verified', { location: 'trial_verification' }); }
      else setError('That OTP is not correct.');
    } catch (e) { failed(e); } finally { setBusy(false); }
  }
  async function resend() {
    if (busy || !requestId || cooldown > 0) return false;
    setBusy(true); setError(''); setNotice('');
    try {
      await resendOtp.mutateAsync({ trialRequestId: requestId });
      const time = Date.now(); setResends(values => [...values.filter(t => t > time - 3_600_000), time]);
      sent(); setNotice('A new code was sent. Use the latest code.'); return true;
    } catch (e) { failed(e); return false; } finally { setBusy(false); }
  }
  return {
    step, busy, error, phoneError, clearPhoneError: () => setPhoneError(null),
    notice, displayMobile, signup, verify, resend, cooldown, validity, resendsLeft: Math.max(0, 3 - recent.length),
  };
}
