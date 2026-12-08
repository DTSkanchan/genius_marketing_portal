import { useState, type FormEvent } from 'react';
import { useSubscribeNewsletter } from '@workspace/api-client-react';

export type NewsletterState =
  | { status: 'idle'; message: '' }
  | { status: 'submitting'; message: '' }
  | { status: 'success'; message: string }
  | { status: 'validation_error'; message: string }
  | { status: 'rate_limited'; message: string }
  | { status: 'network_error'; message: string };

export const NEWSLETTER_SUCCESS_MESSAGE = "Thanks, you're subscribed.";
export const NEWSLETTER_RATE_LIMIT_MESSAGE = 'Please try again in a minute';
export const NEWSLETTER_VALIDATION_MESSAGE = 'Enter a valid email address.';
export const NEWSLETTER_NETWORK_ERROR_MESSAGE = 'Could not subscribe right now. Please try again.';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type ApiErrorLike = {
  status?: number;
  data?: {
    code?: string;
    error?: string;
    fields?: Record<string, string>;
  };
};

export function classifyNewsletterError(err: unknown): NewsletterState {
  const api = err as ApiErrorLike | null;
  if (api?.status === 429 || api?.data?.code === 'RATE_LIMIT') {
    return { status: 'rate_limited', message: NEWSLETTER_RATE_LIMIT_MESSAGE };
  }
  if (api?.status === 400 || api?.data?.code === 'VALIDATION') {
    return {
      status: 'validation_error',
      message: api?.data?.fields?.email || api?.data?.error || NEWSLETTER_VALIDATION_MESSAGE,
    };
  }
  return { status: 'network_error', message: NEWSLETTER_NETWORK_ERROR_MESSAGE };
}

export function useNewsletterForm(entryPoint: string) {
  const subscribe = useSubscribeNewsletter();
  const [email, setEmail] = useState('');
  const [state, setState] = useState<NewsletterState>({ status: 'idle', message: '' });

  const onEmailChange = (value: string) => {
    setEmail(value);
    if (state.status !== 'idle' && state.status !== 'submitting') {
      setState({ status: 'idle', message: '' });
    }
  };

  const submitEmail = (rawEmail: string, onReset?: () => void) => {
    if (subscribe.isPending || state.status === 'submitting') return;
    const trimmed = rawEmail.trim();
    if (!EMAIL_RE.test(trimmed)) {
      setState({ status: 'validation_error', message: NEWSLETTER_VALIDATION_MESSAGE });
      return;
    }
    setState({ status: 'submitting', message: '' });
    subscribe.mutate(
      { data: { email: trimmed, entryPoint } },
      {
        onSuccess: () => {
          setState({ status: 'success', message: NEWSLETTER_SUCCESS_MESSAGE });
          setEmail('');
          onReset?.();
        },
        onError: (err) => {
          setState(classifyNewsletterError(err));
        },
      },
    );
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const input = form.querySelector<HTMLInputElement>('input[type="email"]');
    const currentEmail = input ? input.value : email;
    submitEmail(currentEmail, () => form.reset());
  };

  return {
    email,
    setEmail: onEmailChange,
    state,
    isSubmitting: state.status === 'submitting' || subscribe.isPending,
    onSubmit,
    submitEmail,
  };
}
