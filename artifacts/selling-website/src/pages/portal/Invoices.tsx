import { useState } from 'react';
import { useGetPortalInvoices, getGetPortalInvoicesQueryKey } from '@workspace/api-client-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePortal } from './PortalLayout';
import { InvoiceSheet, type InvoiceSheetData } from './InvoiceSheet';
import { authRequest, formatDate, formatINR, statusClass, useLogoutOn401 } from './portalAuth';

export default function Invoices() {
  const { token, company } = usePortal();
  const [view, setView] = useState<InvoiceSheetData | null>(null);
  const q = useGetPortalInvoices({ query: { enabled: !!token, queryKey: getGetPortalInvoicesQueryKey(), retry: false }, request: authRequest(token) });
  useLogoutOn401(q.error);

  return (
    <div className="max-w-5xl">
      <h1 className="mb-8 font-display text-4xl font-extrabold">Invoices</h1>
      {q.isError ? (
        <div className="rounded-2xl border border-border bg-card p-8">
          <p className="mb-4 font-semibold">Invoices could not be loaded.</p>
          <Button onClick={() => q.refetch()} data-testid="button-retry-invoices">Retry</Button>
        </div>
      ) : !q.data ? (
        <Skeleton className="h-48 w-full" />
      ) : q.data.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center text-muted-foreground" data-testid="text-no-invoices">No invoices yet.</div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50"><TableHead>Issued</TableHead><TableHead className="text-right">Gross</TableHead><TableHead className="text-right">Discount</TableHead><TableHead className="text-right">GST</TableHead><TableHead className="text-right font-bold text-foreground">Total</TableHead><TableHead>Status</TableHead><TableHead /></TableRow>
            </TableHeader>
            <TableBody>
              {q.data.map((i) => (
                <TableRow key={i.invoiceId} className="transition-colors hover:bg-muted/40" data-testid={`row-invoice-${i.invoiceId}`}>
                  <TableCell className="py-4 font-semibold">{formatDate(i.issuedAt)}</TableCell>
                  <TableCell className="py-4 text-right text-muted-foreground">{formatINR(i.gross)}</TableCell>
                  <TableCell className="py-4 text-right text-muted-foreground">{formatINR(i.discount)}</TableCell>
                  <TableCell className="py-4 text-right text-muted-foreground">{formatINR(i.gst)}</TableCell>
                  <TableCell className="py-4 text-right text-base font-extrabold" data-testid={`text-invoice-total-${i.invoiceId}`}>{formatINR(i.total)}</TableCell>
                  <TableCell className="py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${statusClass(i.status)}`}>{i.status}</span></TableCell>
                  <TableCell className="py-4">
                    <Button size="sm" variant="outline" data-testid={`button-view-invoice-${i.invoiceId}`}
                      onClick={() => setView({ invoiceNo: i.invoiceId, orderId: i.orderId, issuedAt: i.issuedAt, company: company.name, gross: i.gross, discount: i.discount, gst: i.gst, total: i.total, status: i.status })}>View</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <InvoiceSheet data={view} onClose={() => setView(null)} />
    </div>
  );
}
