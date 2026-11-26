import { useState } from 'react';
import { Building, Mail, Phone, Send, User } from 'lucide-react';
import { useCreateLead } from '@workspace/api-client-react';
import { toast } from 'sonner';
import { HOME_CONTACT } from '@/data/homeContent';

export function HomeContact() {
  const createLead = useCreateLead();
  const [phoneError, setPhoneError] = useState<string | null>(null);

  const handleContactSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const phone = String(formData.get('phone') ?? '').trim();
    if (!phone) { setPhoneError('Phone number is required'); return; }
    if (phone.replace(/\D/g, '').length < 10) { setPhoneError('Enter a valid phone number (at least 10 digits)'); return; }
    setPhoneError(null);
    createLead.mutate({
      data: {
        contactName: formData.get('name') as string,
        email: formData.get('email') as string,
        phone,
        company: formData.get('company') as string,
        notes: formData.get('message') as string,
        entryPoint: 'Contact Form'
      }
    }, {
      onSuccess: () => {
        toast.success("Message sent! Our team will reach out shortly.");
        (e.target as HTMLFormElement).reset();
      },
      onError: () => toast.error("Failed to send message. Please try again.")
    });
  };

  return (
    <section className="hv3-contact" id="contact" aria-labelledby="home-contact-title">
      <div className="hv3-contact-grid">
        <div className="hv3-contact-copy">
          <h2 id="home-contact-title" className="hv3-contact-title">
            {HOME_CONTACT.titleBefore} <span className="hv3-text-orange">{HOME_CONTACT.titleAccent}</span>{' '}
            <span className="hv3-text-lime">{HOME_CONTACT.titleHighlight}</span>
          </h2>
          <p className="hv3-contact-text">{HOME_CONTACT.text}</p>
          <div className="hv3-info-grid">
            <a href={HOME_CONTACT.call.href} className="hv3-info-card">
              <span className="hv3-info-icon hv3-ic-blue" aria-hidden="true"><Phone className="h-4 w-4" /></span>
              <span className="hv3-info-label">{HOME_CONTACT.call.label}</span>
              <span className="hv3-info-main">{HOME_CONTACT.call.value}</span>
            </a>
            <a href={HOME_CONTACT.email.href} className="hv3-info-card">
              <span className="hv3-info-icon hv3-ic-red" aria-hidden="true"><Mail className="h-4 w-4" /></span>
              <span className="hv3-info-label">{HOME_CONTACT.email.label}</span>
              <span className="hv3-info-main">{HOME_CONTACT.email.value}</span>
            </a>
          </div>
        </div>

        <div className="hv3-form-card">
          <h3>{HOME_CONTACT.formTitle}</h3>
          <form onSubmit={handleContactSubmit}>
            <div className="hv3-field">
              <label htmlFor="home-name">Full Name <span aria-hidden="true">*</span></label>
              <div className="hv3-input-icon">
                <User className="h-4 w-4" aria-hidden="true" />
                <input id="home-name" name="name" required placeholder="John Doe" autoComplete="name" className="hv3-input" />
              </div>
            </div>
            <div className="hv3-field">
              <label htmlFor="home-email">Work Email <span aria-hidden="true">*</span></label>
              <div className="hv3-input-icon">
                <Mail className="h-4 w-4" aria-hidden="true" />
                <input id="home-email" type="email" name="email" required placeholder="john@company.com" autoComplete="email" className="hv3-input" />
              </div>
            </div>
            <div className="hv3-field-row">
              <div className="hv3-field">
                <label htmlFor="home-phone">Phone Number <span aria-hidden="true">*</span></label>
                <div className="hv3-input-icon">
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  <input
                    id="home-phone"
                    type="tel"
                    name="phone"
                    inputMode="tel"
                    autoComplete="tel"
                    aria-required="true"
                    aria-invalid={!!phoneError}
                    aria-describedby={phoneError ? 'home-phone-error' : undefined}
                    onChange={() => phoneError && setPhoneError(null)}
                    placeholder="+91 98765 43210"
                    className="hv3-input"
                    data-testid="input-home-phone"
                  />
                </div>
                {phoneError && <p id="home-phone-error" role="alert" className="hv3-field-error" data-testid="error-home-phone">{phoneError}</p>}
              </div>
              <div className="hv3-field">
                <label htmlFor="home-company">Company Name</label>
                <div className="hv3-input-icon">
                  <Building className="h-4 w-4" aria-hidden="true" />
                  <input id="home-company" name="company" placeholder="Acme Corp" autoComplete="organization" className="hv3-input" />
                </div>
              </div>
            </div>
            <div className="hv3-field">
              <label htmlFor="home-message">Message <span aria-hidden="true">*</span></label>
              <textarea id="home-message" name="message" required rows={4} placeholder="Tell us about your needs..." className="hv3-input hv3-textarea" />
            </div>
            <button type="submit" disabled={createLead.isPending} className="hv3-btn-send" data-testid="button-home-contact-submit">
              <Send className="h-4 w-4" aria-hidden="true" /> {createLead.isPending ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
