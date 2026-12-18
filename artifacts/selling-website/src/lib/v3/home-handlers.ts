import { useEffect, useState, type FormEvent } from 'react';
import { useCreateLead } from '@workspace/api-client-react';
import { useToast } from '@/hooks/use-toast';
import { leadAttribution, publicFormError } from '@/lib/public-forms';
import { usePhoneCountries } from '@/components/PhoneField';
import { extractPhoneServerError, validateNationalPhone } from '@/lib/phone';
import { mountTurnstileWidget } from '@/components/TurnstileCaptcha';

const val = (form: HTMLFormElement, id: string) =>
  ((form.querySelector('#' + id) as HTMLInputElement | HTMLTextAreaElement | null)?.value ?? '').trim();
const mark = (form: HTMLFormElement, id: string, bad: boolean) =>
  form.querySelector('#' + id)?.classList.toggle('is-invalid', bad);

/** Home "Send Us a Message" (#contactForm): same lead payload/validation as the previous Home contact form. */
export function useHomeV3Handlers() {
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaError, setCaptchaError] = useState('');
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const createLead = useCreateLead({ request: { headers: { 'X-Turnstile-Token': captchaToken } } });
  const { toast } = useToast();
  const { countries, defaultIndiaId } = usePhoneCountries();
  const [phone, setPhone] = useState('');
  const [phoneCountryId, setPhoneCountryId] = useState<number | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);

  useEffect(() => {
    const form = document.querySelector<HTMLFormElement>('#contactForm');
    const submit = form?.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (!form || !submit) return;
    const host = document.createElement('div');
    host.dataset.testid = 'captcha-turnstile-home';
    const status = document.createElement('p');
    status.className = 'form-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    form.insertBefore(host, submit);
    form.insertBefore(status, submit);
    const widget = mountTurnstileWidget(host, (token) => {
      setCaptchaToken(token);
      if (token) setCaptchaError('');
    }, setCaptchaError);
    return () => { widget.remove(); host.remove(); status.remove(); };
  }, [captchaResetKey]);

  useEffect(() => {
    const form = document.querySelector<HTMLFormElement>('#contactForm');
    const button = form?.querySelector<HTMLButtonElement>('button[type="submit"]');
    const status = form?.querySelector<HTMLElement>('[role="status"]');
    if (button) button.disabled = createLead.isPending || !captchaToken;
    if (status) status.textContent = captchaError || (captchaToken ? '' : 'Complete the security check to send your message.');
  }, [captchaToken, captchaError, createLead.isPending]);

  const onContactSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (createLead.isPending) return;
    if (!captchaToken) {
      setCaptchaError('Complete the security check before sending your message.');
      return;
    }
    const contactName = val(form, 'fullName');
    const email = val(form, 'email');
    const company = val(form, 'company');
    const notes = val(form, 'message');
    const checks: Array<[string, boolean]> = [
      ['fullName', !contactName],
      ['company', !company],
      ['email', !/^\S+@\S+\.\S+$/.test(email)],
      ['message', !notes],
    ];
    checks.forEach(([id, bad]) => mark(form, id, bad));
    const resolvedCountryId = phoneCountryId ?? defaultIndiaId;
    const country = countries.find(c => c.id === resolvedCountryId);
    const phoneValidation = validateNationalPhone(phone, country);
    setPhoneError(phoneValidation);
    const firstBad = checks.find(([, bad]) => bad);
    if (firstBad || phoneValidation || !country) {
      if (firstBad) {
        toast({ title: 'Please complete the required fields', variant: 'destructive' });
      }
      return;
    }
    createLead.mutate(
      {
        data: {
          ...leadAttribution(),
          contactName,
          email,
          phone: phone.trim(),
          phoneCountryId: country.id,
          company,
          notes,
          entryPoint: 'contact-us',
        },
      },
      {
        onSuccess: () => {
          toast({ title: 'Message sent! Our team will reach out shortly.' });
          form.reset();
          setPhone('');
          setPhoneError(null);
          setCaptchaToken('');
          setCaptchaResetKey(key => key + 1);
        },
        onError: (err) => {
          setCaptchaToken('');
          setCaptchaResetKey(key => key + 1);
          const phoneErr = extractPhoneServerError(err);
          if (phoneErr) {
            setPhoneError(phoneErr);
          } else {
            toast({ title: publicFormError(err), variant: 'destructive' });
          }
        },
      },
    );
  };

  return {
    onContactSubmit,
    phone,
    setPhone,
    phoneCountryId,
    setPhoneCountryId,
    phoneError,
    setPhoneError,
    isSubmitting: createLead.isPending,
  };
}
