import { useState, type FormEvent } from 'react';
import { useCreateLead, useSubscribeMockNewsletter } from '@workspace/api-client-react';
import { useToast } from '@/hooks/use-toast';
import { leadAttribution, publicFormError } from '@/lib/public-forms';
import { usePhoneCountries } from '@/components/PhoneField';
import { extractPhoneServerError, validateNationalPhone } from '@/lib/phone';

const val = (form: HTMLFormElement, id: string) =>
  ((form.querySelector('#' + id) as HTMLInputElement | HTMLTextAreaElement | null)?.value ?? '').trim();
const mark = (form: HTMLFormElement, id: string, bad: boolean) =>
  form.querySelector('#' + id)?.classList.toggle('is-invalid', bad);

/** Home "Send Us a Message" (#contactForm): same lead payload/validation as the previous Home contact form. */
export function useHomeV3Handlers() {
  const createLead = useCreateLead();
  const { toast } = useToast();
  const { countries, defaultIndiaId } = usePhoneCountries();
  const [phone, setPhone] = useState('');
  const [phoneCountryId, setPhoneCountryId] = useState<number | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);

  const onContactSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (createLead.isPending) return;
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
          entryPoint: 'Contact Form',
        },
      },
      {
        onSuccess: () => {
          toast({ title: 'Message sent! Our team will reach out shortly.' });
          form.reset();
          setPhone('');
          setPhoneError(null);
        },
        onError: (err) => {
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

/** MOCK ONLY newsletter: email-only acknowledgement, never forwarded to Admin leads. */
export function useNewsletterSubmit() {
  const subscribe = useSubscribeMockNewsletter();
  const { toast } = useToast();
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (subscribe.isPending) return;
    const form = e.currentTarget;
    const email = val(form, 'newsletterEmail');
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      toast({ title: 'Enter a valid email address', variant: 'destructive' });
      return;
    }
    subscribe.mutate(
      { data: { email } },
      {
        onSuccess: () => { toast({ title: 'Subscribed. Thank you!' }); form.reset(); },
        onError: () => toast({ title: 'Subscription failed. Please try again.', variant: 'destructive' }),
      },
    );
  };
}
