import { useState } from 'react';
import { MessageCircle, X, Send, Video, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCreateLead } from '@workspace/api-client-react';
import { Link } from 'wouter';
import { leadAttribution, publicFormError } from '@/lib/public-forms';
import { PhoneField, usePhoneCountries } from '@/components/PhoneField';
import { extractPhoneServerError, validateNationalPhone } from '@/lib/phone';

export function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'bot', content: 'Hi there! Looking to streamline your HR & Payroll? How can I help you today?' }
  ]);
  const [input, setInput] = useState('');
  const createLead = useCreateLead();
  const { countries, defaultIndiaId } = usePhoneCountries();
  const [contactOpen, setContactOpen] = useState(false);
  const [contactError, setContactError] = useState('');
  const [chatPhone, setChatPhone] = useState('');
  const [chatPhoneCountryId, setChatPhoneCountryId] = useState<number | null>(null);
  const [chatPhoneError, setChatPhoneError] = useState<string | null>(null);

  const handleSend = () => {
    if (!input.trim()) return;
    
    const newMessages = [...messages, { role: 'user', content: input }];
    setMessages(newMessages);
    setInput('');
    
    // Simulate AI response based on keywords
    setTimeout(() => {
      const lower = input.toLowerCase();
      let botResponse = '';
      
      if (lower.includes('price') || lower.includes('cost')) {
        botResponse = 'Our pricing is scalable based on your employee count. We offer Monthly, Quarterly, and Annual plans. I highly recommend checking out our Pricing page or booking a demo for a custom quote.';
      } else if (lower.includes('demo')) {
        botResponse = 'Great! You can book a personalized demo with our experts right now. Choose a time that works for you.';
      } else if (lower.includes('payroll')) {
        botResponse = 'Our Payroll module handles everything from TDS, PF, PT, to automated payslips and bank transfers. Would you like to see a quick 2-minute video on it?';
      } else if (lower.includes('email') || lower.includes('@')) {
        botResponse = 'Please complete your contact details below so our team can reach you.';
        setContactOpen(true);
      } else {
        botResponse = 'I can help you explore our Core HR, Attendance, Payroll, or Performance modules. What is your biggest HR challenge right now?';
      }

      setMessages(prev => [...prev, { role: 'bot', content: botResponse }]);
    }, 1000);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {isOpen && (
        <div className="bg-card border border-border shadow-xl rounded-2xl w-80 sm:w-96 max-w-[calc(100vw-3rem)] max-h-[calc(100dvh-7rem)] mb-4 flex flex-col overflow-hidden animate-in slide-in-from-bottom-5">
          <div className="bg-primary p-4 text-primary-foreground flex items-center justify-between">
            <div>
              <h3 className="font-display font-semibold">Genius Assistant</h3>
              <p className="text-xs opacity-90">Usually replies instantly</p>
            </div>
            <button onClick={() => setIsOpen(false)} className="text-primary-foreground/80 hover:text-white transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <div className="flex-1 p-4 overflow-y-auto min-h-0 max-h-[400px] space-y-4 bg-muted/30">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm ${m.role === 'user' ? 'bg-primary text-primary-foreground rounded-tr-sm' : 'bg-white border border-border text-foreground rounded-tl-sm shadow-sm'}`}>
                  {m.content}
                </div>
              </div>
            ))}
            {contactOpen && <form className="space-y-3" noValidate onSubmit={event => {
              event.preventDefault(); if (createLead.isPending) return;
              const form = event.currentTarget, fields = new FormData(form);
              const read = (key: string) => String(fields.get(key) ?? '').trim();
              const resolvedCountryId = chatPhoneCountryId ?? defaultIndiaId;
              const country = countries.find(c => c.id === resolvedCountryId);
              const phoneErr = validateNationalPhone(chatPhone, country);
              setChatPhoneError(phoneErr);
              if (['company', 'contactName', 'email'].some(key => !read(key))) { setContactError('Complete all required contact fields.'); return; }
              if (phoneErr || !country) { setContactError(''); return; }
              setContactError('');
              createLead.mutate({ data: {
                ...leadAttribution(), company: read('company'), contactName: read('contactName'),
                email: read('email'), phone: chatPhone.trim(), phoneCountryId: country.id, entryPoint: 'Chatbot',
                notes: 'Contact requested through the chat assistant.',
              } }, {
                onSuccess: () => {
                  setContactOpen(false);
                  setChatPhone('');
                  setChatPhoneError(null);
                  setMessages(previous => [...previous, { role: 'bot', content: 'Request received. Our team will reach out shortly.' }]);
                },
                onError: error => {
                  const serverPhoneErr = extractPhoneServerError(error);
                  if (serverPhoneErr) {
                    setChatPhoneError(serverPhoneErr);
                    setContactError('');
                  } else {
                    setContactError(publicFormError(error));
                  }
                },
              });
            }}>
              <Input name="company" required maxLength={200} aria-label="Chat company" placeholder="Company *" />
              <Input name="contactName" required maxLength={100} aria-label="Chat contact name" placeholder="Contact name *" />
              <Input name="email" required type="email" maxLength={100} aria-label="Chat email" placeholder="Email *" />
              <PhoneField
                variant="compact"
                value={chatPhone}
                countryId={chatPhoneCountryId}
                onValueChange={v => { setChatPhone(v); setChatPhoneError(null); }}
                onCountryChange={id => { setChatPhoneCountryId(id); setChatPhoneError(null); }}
                error={chatPhoneError}
                disabled={createLead.isPending}
              />
              {contactError && <p role="alert" className="text-xs text-destructive">{contactError}</p>}
              <Button type="submit" disabled={createLead.isPending}>{createLead.isPending ? 'Sending…' : 'Send contact details'}</Button>
            </form>}
            {messages.length > 1 && messages[messages.length - 1].role === 'bot' && messages[messages.length - 1].content.includes('demo') && (
              <div className="flex justify-start">
                <Link href="/demo" className="inline-flex items-center gap-2 bg-white border border-border shadow-sm rounded-xl px-4 py-3 text-sm text-primary font-medium hover:bg-primary/5 transition-colors">
                  <Video className="w-4 h-4" /> Book a Live Demo <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            )}
          </div>

          <div className="p-3 bg-white border-t border-border">
            <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="flex gap-2">
              <Input 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type your message..."
                className="flex-1 border-muted focus-visible:ring-primary"
              />
              <Button type="submit" size="icon" disabled={!input.trim()}>
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </div>
        </div>
      )}

      <button 
        type="button"
        aria-label={isOpen ? 'Close Genius Assistant' : 'Open Genius Assistant'}
        onClick={() => setIsOpen(!isOpen)}
        className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1c0f85] text-white shadow-lg transition-transform hover:scale-105 active:scale-95"
      >
        {isOpen ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
      </button>
    </div>
  );
}
