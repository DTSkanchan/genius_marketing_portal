import type { ReactNode } from 'react';
import { inr } from '../../lib/checkout/pricing';

export interface EstimateAmounts {
  gross: number;
  discount: number;
  net: number;
  gst: number;
  total: number;
}

export interface EstimateRow {
  key: 'gross' | 'discount' | 'net' | 'gst';
  label: string;
  amount: string;
  isDiscount?: boolean;
}

export function formatEstimateTitle(
  employees: number,
  cycleName: string,
  confirmed = false,
): string {
  const safeCount = Number.isFinite(employees) && employees > 0 ? employees : 0;
  const unit = safeCount === 1 ? 'employee' : 'employees';
  const prefix = confirmed ? 'Order summary' : 'Estimate';
  return `${prefix} for ${safeCount} ${unit} · ${cycleName}`;
}

export function buildEstimateRows(
  amounts: EstimateAmounts,
  couponCode?: string,
): EstimateRow[] {
  const rows: EstimateRow[] = [
    { key: 'gross', label: 'Plan price', amount: inr(amounts.gross) },
  ];
  if (amounts.discount > 0) {
    const trimmed = couponCode?.trim().toUpperCase();
    rows.push({
      key: 'discount',
      label: trimmed ? `Discount (${trimmed})` : 'Discount',
      amount: `−${inr(amounts.discount)}`,
      isDiscount: true,
    });
  }
  rows.push(
    { key: 'net', label: 'Net amount', amount: inr(amounts.net) },
    { key: 'gst', label: 'GST (18%)', amount: inr(amounts.gst) },
  );
  return rows;
}

export interface PricingEstimatePanelProps {
  /** Never render a ₹0 estimate for a Custom tier. */
  isCustom?: boolean;
  isLoading?: boolean;
  error?: string | null;
  errorAction?: ReactNode;
  employees: number;
  cycleName: string;
  slabLabel?: string;
  amounts?: EstimateAmounts | null;
  couponCode?: string;
  /** True after an order is created in Checkout; false for pre-checkout estimates. */
  confirmed?: boolean;
  className?: string;
}

export function PricingEstimatePanel({
  isCustom = false,
  isLoading = false,
  error = null,
  errorAction,
  employees,
  cycleName,
  slabLabel,
  amounts,
  couponCode,
  confirmed = false,
  className,
}: PricingEstimatePanelProps) {
  if (isCustom) return null;

  if (isLoading) {
    return (
      <div
        className={`gp-estimate-card gp-estimate-loading${className ? ` ${className}` : ''}`}
        role="status"
        aria-live="polite"
        aria-label="Loading price estimate"
      >
        <div className="gp-estimate-skel gp-estimate-skel-title" />
        <div className="gp-estimate-rows">
          <div className="gp-estimate-row">
            <span className="gp-estimate-skel gp-estimate-skel-label" />
            <span className="gp-estimate-skel gp-estimate-skel-val" />
          </div>
          <div className="gp-estimate-row">
            <span className="gp-estimate-skel gp-estimate-skel-label" />
            <span className="gp-estimate-skel gp-estimate-skel-val" />
          </div>
          <div className="gp-estimate-row">
            <span className="gp-estimate-skel gp-estimate-skel-label" />
            <span className="gp-estimate-skel gp-estimate-skel-val" />
          </div>
        </div>
        <div className="gp-estimate-divider" />
        <div className="gp-estimate-total">
          <span className="gp-estimate-skel gp-estimate-skel-label" />
          <span className="gp-estimate-skel gp-estimate-skel-total" />
        </div>
        <div className="gp-estimate-skel gp-estimate-skel-note" />
      </div>
    );
  }

  if (error || !amounts) {
    return (
      <div
        className={`gp-estimate-card gp-estimate-error${className ? ` ${className}` : ''}`}
        role="alert"
      >
        <p className="gp-estimate-error-title">Estimate unavailable</p>
        <p className="gp-estimate-error-text">
          {error ?? 'We could not prepare an estimate for these selections.'}
        </p>
        {errorAction && <div className="gp-estimate-error-action">{errorAction}</div>}
      </div>
    );
  }

  const rows = buildEstimateRows(amounts, couponCode);
  const title = formatEstimateTitle(employees, cycleName, confirmed);

  return (
    <div
      className={`gp-estimate-card${className ? ` ${className}` : ''}`}
      data-testid="pricing-estimate-panel"
    >
      <p className="gp-estimate-title">{title}</p>
      {slabLabel && (
        <p className="gp-estimate-slab" data-testid="estimate-slab-label">
          Pricing slab: <strong>{slabLabel}</strong>
        </p>
      )}
      <dl className="gp-estimate-rows">
        {rows.map((row) => (
          <div
            key={row.key}
            className={`gp-estimate-row${row.isDiscount ? ' is-discount' : ''}`}
          >
            <dt>{row.label}</dt>
            <dd>{row.amount}</dd>
          </div>
        ))}
      </dl>
      <div className="gp-estimate-divider" aria-hidden="true" />
      <div className="gp-estimate-total">
        <span className="gp-estimate-total-label">
          {confirmed ? 'Total due today' : 'Total payable'}
        </span>
        <strong className="gp-estimate-total-value">{inr(amounts.total)}</strong>
      </div>
      {!confirmed && (
        <p className="gp-estimate-note">
          Estimate. The final amount is confirmed at checkout.
        </p>
      )}
    </div>
  );
}
