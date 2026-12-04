import { useEffect, useRef, useState } from 'react';
import { getGatewayReceipt } from '@workspace/api-client-react';
import { errMessage, useLogoutOn401 } from './portalAuth';

export default function PaymentReceipt({ invoiceId }: { invoiceId: string }) {
  const [html, setHtml] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);
  const frame = useRef<HTMLIFrameElement>(null);
  useLogoutOn401(error);
  useEffect(() => {
    const abort = new AbortController(); setError(null); setHtml(null);
    getGatewayReceipt(invoiceId, { signal: abort.signal }).then(setHtml).catch(e => { if (!abort.signal.aborted) setError(e); });
    return () => abort.abort();
  }, [invoiceId, attempt]);
  if (error) return <p role="alert">{errMessage(error, 'Payment receipt could not be loaded.')} <button className="btn ghost" onClick={() => setAttempt(a => a + 1)}>Retry</button></p>;
  if (html === null) return <p role="status">Loading payment receipt…</p>;
  // Sandbox and CSP protect the portal even if upstream HTML contains active content.
  const safeHtml = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; base-uri \'none\'; form-action \'none\'">' + html;
  return <>
    <button className="btn" type="button" data-testid="button-print-receipt" onClick={() => frame.current?.contentWindow?.print()}>Print</button>
    <iframe ref={frame} title="Payment receipt" sandbox="allow-same-origin allow-modals" srcDoc={safeHtml}
      style={{ width: '100%', minHeight: 700, border: 0 }} data-testid="payment-receipt" />
  </>;
}
