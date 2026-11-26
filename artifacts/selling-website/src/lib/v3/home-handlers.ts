import type { FormEvent } from 'react';
import { useCreateLead } from '@workspace/api-client-react';
import { useToast } from '@/hooks/use-toast';

const val = (form: HTMLFormElement, id: string) =>
  ((form.querySelector('#' + id) as HTMLInputElement | HTMLTextAreaElement | null)?.value ?? '').trim();
const mark = (form: HTMLFormElement, id: string, bad: boolean) =>
  form.querySelector('#' + id)?.classList.toggle('is-invalid', bad);

/** Home "Send Us a Message" (#contactForm): same lead payload/validation as the previous Home contact form. */
export function useHomeV3Handlers() {
  const createLead = useCreateLead();
  const { toast } = useToast();

  const onContactSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (createLead.isPending) return;
    const contactName = val(form, 'fullName');
    const email = val(form, 'email');
    const phone = val(form, 'phone');
    const company = val(form, 'company');
    const notes = val(form, 'message');
    const checks: Array<[string, boolean]> = [
      ['fullName', !contactName],
      ['email', !/^\S+@\S+\.\S+$/.test(email)],
      ['phone', phone.replace(/\D/g, '').length < 10],
      ['message', !notes],
    ];
    checks.forEach(([id, bad]) => mark(form, id, bad));
    const firstBad = checks.find(([, bad]) => bad);
    if (firstBad) {
      toast({
        title: firstBad[0] === 'phone' ? (phone ? 'Enter a valid phone number (at least 10 digits)' : 'Phone number is required') : 'Please complete the required fields',
        variant: 'destructive',
      });
      return;
    }
    createLead.mutate(
      { data: { contactName, email, phone, company, notes, entryPoint: 'Contact Form' } },
      {
        onSuccess: () => { toast({ title: 'Message sent! Our team will reach out shortly.' }); form.reset(); },
        onError: () => toast({ title: 'Failed to send message. Please try again.', variant: 'destructive' }),
      },
    );
  };

  return { onContactSubmit };
}

/** Footer newsletter (#newsletterForm): email-only lead. */
export function useNewsletterSubmit() {
  const createLead = useCreateLead();
  const { toast } = useToast();
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const email = val(form, 'newsletterEmail');
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      toast({ title: 'Enter a valid email address', variant: 'destructive' });
      return;
    }
    createLead.mutate(
      { data: { email, contactName: '', company: '', phone: '', entryPoint: 'Newsletter' } },
      {
        onSuccess: () => { toast({ title: 'Subscribed. Thank you!' }); form.reset(); },
        onError: () => toast({ title: 'Subscription failed. Please try again.', variant: 'destructive' }),
      },
    );
  };
}
