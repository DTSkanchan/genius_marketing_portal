import { useMemo, useState } from 'react';
import { Link } from 'wouter';
import { useUnsubscribeNewsletter } from '@workspace/api-client-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { CheckCircle2, MailX, AlertCircle } from 'lucide-react';

type UnsubscribeState =
  | { status: 'confirm' }
  | { status: 'submitting' }
  | { status: 'unsubscribed' }
  | { status: 'invalid'; message: string }
  | { status: 'error'; message: string };

const INVALID_TOKEN_MESSAGE = 'This unsubscribe link is not valid.';

export default function NewsletterUnsubscribe() {
  const token = useMemo(
    () => new URLSearchParams(window.location.search).get('token') ?? '',
    [],
  );
  const unsubscribe = useUnsubscribeNewsletter();
  const [state, setState] = useState<UnsubscribeState>({ status: 'confirm' });

  const handleConfirm = () => {
    if (unsubscribe.isPending || state.status === 'submitting') return;
    if (!token) {
      setState({ status: 'invalid', message: INVALID_TOKEN_MESSAGE });
      return;
    }
    setState({ status: 'submitting' });
    unsubscribe.mutate(
      { data: { token } },
      {
        onSuccess: () => {
          setState({ status: 'unsubscribed' });
        },
        onError: (err) => {
          const api = err as { status?: number; data?: { code?: string; fields?: Record<string, string> } } | null;
          if (api?.status === 429 || api?.data?.code === 'RATE_LIMIT') {
            setState({ status: 'error', message: 'Please try again in a minute' });
          } else if (api?.status === 400 || api?.data?.code === 'VALIDATION') {
            setState({ status: 'invalid', message: INVALID_TOKEN_MESSAGE });
          } else {
            setState({
              status: 'error',
              message: 'Could not process your request right now. Please try again.',
            });
          }
        },
      },
    );
  };

  return (
    <AppLayout>
      <div className="relative overflow-hidden py-32 px-4 bg-background text-foreground flex-1 flex items-center justify-center">
        <div className="absolute inset-0 bg-dot-pattern opacity-20 pointer-events-none" />
        <div className="w-full max-w-lg bg-card border border-border rounded-3xl p-8 md:p-12 shadow-xl relative z-10 text-center">
          {state.status === 'unsubscribed' ? (
            <div data-testid="unsubscribe-success">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h1 className="font-display text-3xl font-bold mb-4 text-foreground">
                You have been unsubscribed.
              </h1>
              <p className="text-muted-foreground mb-8 leading-relaxed">
                You will no longer receive GeniusPayHR newsletter emails.
              </p>
              <Button asChild className="rounded-2xl h-12 px-8 font-bold">
                <Link href="/">Back to Home</Link>
              </Button>
            </div>
          ) : state.status === 'invalid' ? (
            <div data-testid="unsubscribe-invalid" role="alert">
              <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-6">
                <AlertCircle className="w-8 h-8" />
              </div>
              <h1 className="font-display text-3xl font-bold mb-4 text-foreground">
                {state.message}
              </h1>
              <p className="text-muted-foreground mb-8 leading-relaxed">
                Please check the link in your email or contact us if you continue to receive messages.
              </p>
              <Button asChild variant="outline" className="rounded-2xl h-12 px-8 font-bold">
                <Link href="/">Back to Home</Link>
              </Button>
            </div>
          ) : (
            <div data-testid="unsubscribe-confirm">
              <div className="w-16 h-16 rounded-2xl bg-muted text-foreground flex items-center justify-center mx-auto mb-6">
                <MailX className="w-8 h-8" />
              </div>
              <h1 className="font-display text-3xl font-bold mb-4 text-foreground">
                Unsubscribe from the GeniusPayHR newsletter?
              </h1>
              <p className="text-muted-foreground mb-8 leading-relaxed">
                Click the button below to stop receiving newsletter updates from GeniusPayHR.
              </p>
              {state.status === 'error' && (
                <p role="alert" className="mb-6 text-sm font-semibold text-red-600">
                  {state.message}
                </p>
              )}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <Button
                  type="button"
                  onClick={handleConfirm}
                  disabled={state.status === 'submitting'}
                  className="w-full sm:w-auto rounded-2xl h-12 px-8 font-bold bg-[var(--color-core-hr)] hover:bg-[var(--color-core-hr)]/90 text-white border-0"
                  data-testid="button-confirm-unsubscribe"
                >
                  {state.status === 'submitting' ? 'Unsubscribing…' : 'Unsubscribe'}
                </Button>
                <Button asChild variant="outline" className="w-full sm:w-auto rounded-2xl h-12 px-8 font-bold">
                  <Link href="/">Back to Home</Link>
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
