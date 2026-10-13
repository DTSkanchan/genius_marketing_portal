import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Printer } from 'lucide-react';
import { formatINR, formatDate } from './portalAuth';

export interface InvoiceSheetData {
  invoiceNo: string;
  orderId: string;
  issuedAt?: string;
  company?: string;
  gross: number;
  discount: number;
  gst: number;
  total: number;
  status: string;
}

export function InvoiceSheet({ data, onClose }: { data: InvoiceSheetData | null; onClose: () => void }) {
  return (
    <Dialog open={!!data} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <style>{`@media print{body *{visibility:hidden}#invoice-print,#invoice-print *{visibility:visible}#invoice-print{position:fixed;left:0;top:0;width:100%;padding:32px}.no-print{display:none!important}}`}</style>
        {data && (
          <div id="invoice-print" data-testid="invoice-print">
            <DialogHeader>
              <DialogTitle className="font-display text-2xl">Tax Invoice</DialogTitle>
              <DialogDescription>Prototype document, not a GST-compliant invoice.</DialogDescription>
            </DialogHeader>
            <div className="mt-5 grid grid-cols-2 gap-4 rounded-xl border border-border bg-muted/50 p-4 text-sm" data-testid="block-invoice-header">
              <div><div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Invoice</div><div className="break-all font-mono font-bold">{data.invoiceNo}</div></div>
              <div><div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Order</div><div className="break-all font-mono font-bold">{data.orderId}</div></div>
              {data.company && <div><div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Billed to</div><div className="font-bold">{data.company}</div></div>}
              {data.issuedAt && <div><div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Issued</div><div className="font-bold">{formatDate(data.issuedAt)}</div></div>}
            </div>
            <div className="mt-6 space-y-4 border-t border-border pt-5 text-sm" data-testid="block-invoice-amounts">
              <div className="flex justify-between gap-4"><span className="text-muted-foreground">Subtotal</span><span className="font-bold">{formatINR(data.gross)}</span></div>
              <div className="flex justify-between gap-4"><span className="text-muted-foreground">Discount</span><span className="font-bold">-{formatINR(data.discount)}</span></div>
              <div className="flex justify-between gap-4"><span className="text-muted-foreground">GST</span><span className="font-bold">{formatINR(data.gst)}</span></div>
              <div className="flex items-baseline justify-between gap-4 border-t border-border pt-4 text-base" data-testid="row-invoice-total"><span className="font-bold">Total</span><span className="font-extrabold" data-testid="text-invoice-total">{formatINR(data.total)}</span></div>
              <div className="text-xs text-muted-foreground">Status: {data.status}</div>
            </div>
            <Button className="no-print mt-6 w-full" onClick={() => window.print()} data-testid="button-print-invoice">
              <Printer className="mr-2 h-4 w-4" /> Print
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
