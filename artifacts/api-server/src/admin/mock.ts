import { randomUUID, randomInt, scryptSync, timingSafeEqual } from "node:crypto";
import type {
  AdminAccount, AdminCompany, AdminCreatedOrder, AdminDemoInput, AdminInviteInput, AdminInvoice,
  AdminLeadInput, AdminLeadResult, AdminLoginInput, AdminOrderInput, AdminOrderStatus,
  AdminPaymentInput, AdminPaymentResult, AdminPortalUser, AdminSession, AdminSlot, AdminSubscription,
  AdminTrialInput,
} from "@workspace/api-zod";
import { logger } from "../lib/logger";
import { AdminFault, contract, invalid, missing, validateInput, type AdminAdapter, type AdminReply, type CallOptions, type Method } from "./protocol";
import { portalCycleNames, priceCycleKeys, ist, mockAvailability, mockCities, mockLookups, mockModules, mockPackages, mockStates } from "./catalogue";

type User = AdminPortalUser & { companyId: string; hash: string; failures: number; lockedUntil: number };
type Order = {
  public: AdminCreatedOrder; input: Omit<AdminOrderInput, "password">; hash: string;
  state: AdminOrderStatus; renewalCompany: string | null; paymentId?: string;
};
type Trial = {
  input: AdminTrialInput; formattedMobile: string; phoneCode: string;
  otp: string; until: number; verified: boolean; wrong: number;
  resends: number[]; sent: number[];
};
type DemoRecord = {
  demoRequestId: string; email: string; mode: string; slotKey: string; slots: AdminSlot[]; createdAt: number;
};
function validatePhone(raw: string | null | undefined, countryId: number | null | undefined, field: "phone" | "mobile", required: boolean) {
  const trimmed = typeof raw === "string" ? raw.trim() : "";
  if (!trimmed) {
    if (required) invalid(field, "Enter a mobile number.");
    return null;
  }
  if (countryId == null || !Number.isInteger(countryId)) {
    invalid("phoneCountryId", "Select a country code for the phone number.");
  }
  const country = mockLookups.countries.find(c => c.id === countryId);
  if (!country) invalid("phoneCountryId", "Select a valid country code.");
  if (trimmed.includes("+") || !/^[0-9\s\-()]+$/.test(trimmed) || trimmed.length > 30) {
    invalid(field, "Enter the mobile number without the country code.");
  }
  const digits = trimmed.replace(/\D/g, "");
  if (country.phoneCode === "+91") {
    if (!/^[6-9]\d{9}$/.test(digits)) invalid(field, "Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.");
  } else if (digits.length < 7 || digits.length > 15) {
    invalid(field, "Enter a valid mobile number (7 to 15 digits).");
  }
  return { national: digits, phoneCode: country.phoneCode, countryId: country.id };
}
export function passwordHash(password: string): string {
  const salt = randomUUID();
  return `${salt}:${scryptSync(password, salt, 32).toString("hex")}`;
}
function matches(password: string, hash: string): boolean {
  const [salt, key] = hash.split(":");
  return timingSafeEqual(scryptSync(password, salt, 32), Buffer.from(key, "hex"));
}
function plusMonths(start: string, cycle: keyof typeof priceCycleKeys): string {
  const d = new Date(start);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + ({ 0: 1, 1: 3, 2: 6, 3: 12 } as const)[cycle]);
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  return ist(d);
}
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export class MockAdminAdapter implements AdminAdapter {
  readonly mode = "mock" as const;
  readonly orders = new Map<string, Order>();
  readonly companies = new Map<string, AdminCompany>();
  readonly users = new Map<string, User>();
  readonly invoices = new Map<string, AdminInvoice & { companyId: string }>();
  readonly trials = new Map<string, Trial>();
  readonly leads = new Map<string, { input: AdminLeadInput; result: AdminLeadResult; normalizedPhone: string }>();
  private demos: DemoRecord[] = [];
  private accesses = new Map<string, { userId: string; until: number }>();
  private refreshes = new Map<string, { userId: string; used: boolean; until: number }>();
  private idempotency = new Map<string, { fingerprint: string; orderId: string }>();
  private limits = new Map<string, { count: number; until: number }>();
  private hrmsUrls = new Map<string, string>();
  // Server-side fixture controls only, never exposed as a real Admin endpoint.
  readonly scheduledSlots = new Set<string>();

  constructor() { this.seedDemo(); }
  advanceHrms(companyId: string) {
    const company = this.companies.get(companyId); if (!company) missing();
    company.hrmsSetupStatus = company.hrmsSetupStatus === "Under Review" ? "In Progress" : "Ready";
    if (company.hrmsSetupStatus === "Ready") this.hrmsUrls.set(companyId, `https://sandbox.geniuspayhr.example/hrms/${companyId}`);
  }
  private availability(days = 14) {
    return mockAvailability(days).map(owner => ({ ...owner, slots: owner.slots.filter(s =>
      !this.scheduledSlots.has(`${owner.bdUserId}:${Date.parse(s.start)}`)) }));
  }
  private seedDemo() {
    const id = randomUUID(), companyId = randomUUID();
    this.companies.set(companyId, {
      id: companyId, name: "Portal Demo Company", industry: "Technology",
      location: { country: "India", state: "West Bengal", city: "Kolkata" }, employeeCount: 10,
      package: mockPackages[0].name, billingCycle: "quarterly", startDate: ist(),
      endDate: plusMonths(ist(), 1), status: "Active", hrmsSetupStatus: "Under Review",
      modulesTaken: [{ id: 2, name: "Settings" }], paymentDoneDate: ist(), totalPayable: 14247,
    });
    this.users.set(id, { id, companyId, name: "Demo Admin", email: "portal.demo.1791925716@example.com",
      role: "company_admin", status: "Active", hash: passwordHash("PortalDemo@123"), failures: 0, lockedUntil: 0, lastLoginAt: null });
    // Existing active billing-customer fixture, not an invitation activation path.
    const billingId = randomUUID();
    this.users.set(billingId, { id: billingId, companyId, name: "Demo Billing", email: "billing.demo@example.test",
      role: "billing_only", status: "Active", hash: passwordHash("PortalDemo@123"), failures: 0, lockedUntil: 0, lastLoginAt: null });
    const invoiceId = randomUUID();
    this.invoices.set(invoiceId, { invoiceId, companyId, invoiceNumber: "MOCK/000001",
      orderId: randomUUID(), gross: 14247, discount: 0, gst: 2564, total: 16811,
      status: "Paid", issuedAt: ist(), pdfUrl: `/api/WebsiteCustomerPortal/portal/invoices/${invoiceId}/pdf` });
  }
  private rate(key: string, max: number, window: number) {
    let limit = this.limits.get(key);
    if (!limit || limit.until <= Date.now()) { limit = { count: 0, until: Date.now() + window }; this.limits.set(key, limit); }
    if (++limit.count > max) throw new AdminFault(429, "RATE_LIMIT", "Too many requests. Please try again later.", {}, undefined,
      String(Math.ceil((limit.until - Date.now()) / 1000)));
  }
  private session(user: User): AdminSession {
    const accessToken = randomUUID(), refreshToken = randomUUID();
    this.accesses.set(accessToken, { userId: user.id, until: Date.now() + 3_600_000 });
    this.refreshes.set(refreshToken, { userId: user.id, used: false, until: Date.now() + 604_800_000 });
    return { accessToken, refreshToken, expiresIn: 3600, accessTokenExpiresAt: ist(new Date(Date.now() + 3_600_000)),
      user: { id: user.id, companyId: user.companyId, companyName: this.companies.get(user.companyId)!.name,
        name: user.name, email: user.email, role: user.role } };
  }
  private account(token?: string, admin = false): User {
    const access = token ? this.accesses.get(token) : undefined;
    const user = access && access.until > Date.now() ? this.users.get(access.userId) : undefined;
    if (!user || user.status !== "Active") throw new AdminFault(401, "UNAUTHORIZED", "Your session expired. Please sign in.");
    if (admin && user.role !== "company_admin") throw new AdminFault(403, "FORBIDDEN", "This action requires a Company Admin.");
    return user;
  }
  private safeUser(user: User): AdminPortalUser {
    return { id: user.id, name: user.name, email: user.email, role: user.role, status: user.status, lastLoginAt: user.lastLoginAt ?? null };
  }
  private currentCompany(user: User): AdminCompany {
    const c = this.companies.get(user.companyId);
    if (!c) missing();
    const days = c.endDate ? Math.ceil((Date.parse(c.endDate) - Date.now()) / 86_400_000) : null;
    return { ...c, status: days === null ? null : days < 0 ? "Expired" : days <= 15 ? "Expiring Soon" : "Active" };
  }
  private emailExists(email: string) {
    return [...this.users.values()].some(u => u.email.toLowerCase() === email.toLowerCase());
  }
  private createOrder(input: AdminOrderInput, key?: string, renewalCompany: string | null = null): AdminCreatedOrder {
    const { password, ...safe } = input;
    const fingerprint = JSON.stringify({ ...safe, renewalCompany });
    if (key) {
      if (key.length > 100) invalid("Idempotency-Key", "Use a key no longer than 100 characters.");
      const existing = this.idempotency.get(`create:${key}`);
      if (existing) {
        if (existing.fingerprint !== fingerprint) invalid("Idempotency-Key", "This key was already used for a different attempt.");
        return this.orders.get(existing.orderId)!.public;
      }
    }
    const pkg = mockPackages.find(p => p.id === input.packageId);
    if (!pkg) throw new AdminFault(404, "NOT_FOUND", "Package not found.", { packageId: "Unknown package." });
    if (pkg.isCustom) throw new AdminFault(400, "NOT_PURCHASABLE", "Contact Sales for this package.");
    const tier = pkg.pricingTiers.find(t => input.employeeCount >= t.minUsers && input.employeeCount <= t.maxUsers);
    if (!tier) invalid("employeeCount", "Employee count is outside the available pricing bands.");
    const gross = tier.prices[priceCycleKeys[input.billingCycle]];
    if (!gross) {
      if (renewalCompany && input.billingCycle === 2) {
        invalid("billingCycle", "No half-yearly price is set for this plan. Please contact support");
      }
      invalid("billingCycle", "That billing period is not available for this plan.");
    }
    if (!renewalCompany && this.emailExists(input.email)) throw new AdminFault(409, "EMAIL_EXISTS", "An account with this email already exists. Sign in instead.");
    if (input.gstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(input.gstin.toUpperCase())) invalid("gstin", "Enter a valid 15-character GSTIN.");
    if (input.phone && input.phone.trim()) validatePhone(input.phone, input.phoneCountryId, "phone", false);
    if (input.industryId && !mockLookups.industries.some(i => i.id === input.industryId)) invalid("industryId", "Unknown industry.");
    if (input.countryId && !mockLookups.countries.some(c => c.id === input.countryId)) invalid("countryId", "Unknown country.");
    if (input.stateId && (!mockStates.some(s => s.id === input.stateId) || input.countryId !== 1)) invalid("stateId", "State does not belong to the selected country.");
    if (input.cityId && !mockCities[input.stateId ?? 0]?.some(c => c.id === input.cityId)) invalid("cityId", "City does not belong to the selected state.");
    const coupons: Record<string, number> = { WELCOME10: 10, GENIUS20: 20, ANNUAL15: 15 };
    const percent = input.couponCode ? coupons[input.couponCode.toUpperCase()] : 0;
    if (percent === undefined) invalid("couponCode", "Coupon is not valid.");
    const discount = Math.round(gross * percent / 100), net = gross - discount, gst = Math.round(net * 18 / 100);
    if (net <= 0) invalid("couponCode", "Amount before GST must be positive.");
    const orderId = randomUUID();
    const result: AdminCreatedOrder = { orderId, status: "Created", gatewayOrderId: `order_mock_${orderId}`,
      gatewayKeyId: "mock_not_a_razorpay_key", gross, discount, gst, total: net + gst,
      amountPaise: (net + gst) * 100, currency: "INR", expiresAt: ist(new Date(Date.now() + 86_400_000)) };
    const state: AdminOrderStatus = { orderId, status: "Created", gross, discount, gst, total: result.total,
      currency: "INR", companyId: null, invoiceNumber: null, invoiceUrl: null };
    this.orders.set(orderId, { public: result, state, input: safe, hash: renewalCompany ? "" : passwordHash(password), renewalCompany });
    if (key) this.idempotency.set(`create:${key}`, { fingerprint, orderId });
    return result;
  }
  private pay(orderId: string, payment: AdminPaymentInput, key?: string): AdminPaymentResult {
    const order = this.orders.get(orderId);
    if (!order) missing();
    if (payment.razorpayOrderId !== order.public.gatewayOrderId || payment.razorpaySignature !== "mock-signature" || !payment.razorpayPaymentId.startsWith("pay_mock_")) {
      throw new AdminFault(400, "PAYMENT_INVALID", "Payment could not be verified.");
    }
    if (key) {
      const fingerprint = JSON.stringify(payment);
      const old = this.idempotency.get(`verify:${key}`);
      if (old && (old.orderId !== orderId || old.fingerprint !== fingerprint)) invalid("Idempotency-Key", "This key was used for a different payment.");
      this.idempotency.set(`verify:${key}`, { fingerprint, orderId });
    }
    if (order.state.status === "Paid") return { orderId, status: "Paid", alreadyProcessed: true,
      companyId: order.state.companyId, invoiceNumber: order.state.invoiceNumber, invoiceUrl: order.state.invoiceUrl, session: null };
    if (order.state.status === "UnderReview" || (!order.renewalCompany && this.emailExists(order.input.email))) {
      order.state.status = "UnderReview";
      return { orderId, status: "UnderReview", alreadyProcessed: false, companyId: null, invoiceNumber: null, invoiceUrl: null, session: null };
    }
    const input = order.input, pkg = mockPackages.find(p => p.id === input.packageId)!;
    let user: User | undefined;
    let companyId = order.renewalCompany;
    if (!companyId) {
      companyId = randomUUID();
      this.companies.set(companyId, {
        id: companyId, name: input.companyName,
        industry: mockLookups.industries.find(i => i.id === input.industryId)?.name ?? null,
        location: { country: input.countryId === 1 ? "India" : null,
          state: mockStates.find(s => s.id === input.stateId)?.name ?? null,
          city: mockCities[input.stateId ?? 0]?.find(c => c.id === input.cityId)?.name ?? null },
        employeeCount: input.employeeCount, package: pkg.name, billingCycle: portalCycleNames[input.billingCycle],
        startDate: ist(), endDate: plusMonths(ist(), input.billingCycle), status: "Active",
        hrmsSetupStatus: "Under Review", modulesTaken: [{ id: 2, name: "Settings" }],
        paymentDoneDate: ist(), totalPayable: order.state.gross - order.state.discount,
      });
      user = { id: randomUUID(), companyId, name: input.contactName, email: input.email.toLowerCase(), role: "company_admin",
        status: "Active", hash: order.hash, failures: 0, lockedUntil: 0, lastLoginAt: ist() };
      this.users.set(user.id, user);
      order.hash = "";
    } else {
      const company = this.companies.get(companyId);
      if (!company) missing();
      const end = company.endDate && Date.parse(company.endDate) > Date.now() ? company.endDate : ist();
      company.endDate = plusMonths(end, input.billingCycle);
      company.totalPayable = order.state.gross - order.state.discount;
      company.paymentDoneDate = ist();
    }
    const invoiceId = randomUUID(), invoiceNumber = `MOCK/${String(this.invoices.size + 1).padStart(6, "0")}`;
    const pdfUrl = `/api/WebsiteCustomerPortal/portal/invoices/${invoiceId}/pdf`;
    this.invoices.set(invoiceId, { invoiceId, companyId, invoiceNumber, orderId, gross: order.state.gross,
      discount: order.state.discount, gst: order.state.gst, total: order.state.total, status: "Paid", issuedAt: ist(), pdfUrl });
    Object.assign(order.state, { status: "Paid", companyId, invoiceNumber, invoiceUrl: pdfUrl });
    order.paymentId = payment.razorpayPaymentId;
    return { orderId, status: "Paid", alreadyProcessed: false, companyId, invoiceNumber, invoiceUrl: pdfUrl,
      session: user ? this.session(user) : null };
  }
  async request<T>(method: Method, path: string, options: CallOptions = {}): Promise<AdminReply<T>> {
    const requestId = randomUUID(), spec = contract(method, path);
    try {
      const body = validateInput(spec.input, options.body);
      const data = await this.dispatch(method, path, body, options);
      return { data: spec.output.parse(data) as T, requestId, status: path === "/track/events" ? 202 : 200 };
    } catch (error) {
      if (error instanceof AdminFault) { error.requestId = requestId; throw error; }
      logger.error({ requestId }, "Mock Admin contract failed");
      throw new AdminFault(500, "SERVER_ERROR", "The service is temporarily unavailable.", {}, requestId);
    }
  }
  private async dispatch(method: Method, fullPath: string, body: unknown, options: CallOptions): Promise<unknown> {
    const [path, query] = fullPath.split("?");
    const params = new URLSearchParams(query);
    if (path === "/healthz") return { status: "ok" };
    if (path === "/public/packages") return mockPackages;
    if (path === "/public/modules") return mockModules;
    if (path === "/public/lookups") return mockLookups;
    if (path === "/public/lookups/states") return Number(params.get("countryId")) === 1 ? mockStates : [];
    if (path === "/public/lookups/cities") return mockCities[Number(params.get("stateId"))] ?? [];
    if (path === "/public/demo-availability") return this.availability(Number(params.get("days")) || 14);
    if (path === "/public/coupons/validate") {
      this.rate("coupon", 60, 60_000);
      const b = body as { code: string; packageId: number; billingCycle: keyof typeof priceCycleKeys };
      const pkg = mockPackages.find(p => p.id === b.packageId);
      const priceKey = priceCycleKeys[b.billingCycle];
      if (pkg && !pkg.isCustom && (!pkg.prices[priceKey] || pkg.pricingTiers.some(t => !t.prices[priceKey]))) {
        invalid("billingCycle", "That billing period is not available for this plan.");
      }
      const percent = ({ WELCOME10: 10, GENIUS20: 20, ANNUAL15: 15 } as Record<string, number>)[b.code.toUpperCase()];
      return { valid: !!percent, discountPercent: percent ?? 0, message: percent ? "Coupon applied" : "Coupon is not valid" };
    }
    if (path === "/public/newsletter-subscribe") {
      this.rate("newsletter", 30, 60_000);
      const b = body as { email: string; entryPoint?: string | null };
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email.trim())) invalid("email", "Enter a valid email address.");
      return { subscribed: true };
    }
    if (path === "/public/newsletter-unsubscribe") {
      this.rate("newsletter", 30, 60_000);
      const b = body as { token: string };
      if (!b.token.trim() || b.token.trim() === "invalid") invalid("token", "The unsubscribe link is not valid");
      return { unsubscribed: true };
    }
    if (path === "/leads") {
      this.rate("leads", 60, 60_000);
      const b = body as AdminLeadInput;
      const checked = validatePhone(b.phone, b.phoneCountryId, "phone", true)!;
      const normalizedPhone = `${checked.phoneCode}:${checked.national}`;
      const normalizedEmail = b.email.trim().toLowerCase();
      const old = [...this.leads.values()].find(l => l.input.email.trim().toLowerCase() === normalizedEmail);
      if (old) {
        const incomingNotes = b.notes?.trim();
        if (incomingNotes) {
          const singleLine = incomingNotes.replace(/[\r\n\t]+/g, " ");
          const clipped = singleLine.length > 1000 ? `${singleLine.slice(0, 997)}...` : singleLine;
          const stamp = ist().slice(0, 16).replace("T", " ");
          const entryPoint = b.entryPoint?.trim() || "unknown";
          const line = `Website contact | ${entryPoint} | ${stamp} IST: ${clipped}`;
          const existingNotes = old.input.notes?.trim();
          old.input = { ...old.input, notes: existingNotes ? `${existingNotes}\n${line}` : line };
        }
        return { ...old.result, isExisting: true };
      }
      const result: AdminLeadResult = { leadId: randomUUID(), status: "New", createdAt: ist(), isExisting: false };
      this.leads.set(result.leadId, { input: b, result, normalizedPhone }); return result;
    }
    if (path === "/demo-requests") {
      this.rate("demo", 60, 60_000);
      const b = body as AdminDemoInput;
      const lead = this.leads.get(b.leadId);
      if (!lead) missing();
      const starts = b.preferredSlots.map(s => Date.parse(s.start));
      if (new Set(starts).size !== starts.length) invalid("preferredSlots", "Choose distinct slots.");
      const available = this.availability(31);
      const slots = b.preferredSlots.map(s => {
        if (s.bdUserId && this.scheduledSlots.has(`${s.bdUserId}:${Date.parse(s.start)}`)) {
          throw new AdminFault(409, "SLOT_TAKEN", "That slot was just taken, pick another.");
        }
        const owner = s.bdUserId ? available.find(o => o.bdUserId === s.bdUserId) : available[0];
        const slot = owner?.slots.find(v => Date.parse(v.start) === Date.parse(s.start));
        if (!slot || (s.end && Date.parse(s.end) !== Date.parse(slot.end))) invalid("preferredSlots", "Choose an available working-hours slot.");
        return slot;
      });
      const mode = b.mode.toLowerCase();
      const slotKey = [...starts].sort((x, y) => x - y).join(",");
      const existing = this.demos.find(d => d.email === lead.input.email.toLowerCase() && d.mode === mode && d.slotKey === slotKey && Date.now() - d.createdAt < 86_400_000);
      if (existing) return { demoRequestId: existing.demoRequestId, status: "Pending Confirmation", mode: existing.mode, slots: existing.slots };
      const demoRequestId = randomUUID();
      this.demos.push({ demoRequestId, email: lead.input.email.toLowerCase(), mode, slotKey, slots, createdAt: Date.now() });
      return { demoRequestId, status: "Pending Confirmation", mode, slots };
    }
    if (path === "/trial-requests") {
      this.rate("otp", 20, 600_000);
      const b = body as AdminTrialInput;
      if (!this.leads.has(b.leadId)) missing();
      const checked = validatePhone(b.mobile, b.phoneCountryId, "mobile", true)!;
      const formattedMobile = `${checked.phoneCode} ${checked.national}`;
      this.rate(`mobile:${checked.phoneCode}:${checked.national}`, 5, 3_600_000);
      const id = randomUUID();
      this.trials.set(id, { input: b, formattedMobile, phoneCode: checked.phoneCode, otp: "123456", until: Date.now() + 300_000, verified: false, wrong: 0, resends: [], sent: [Date.now()] });
      // MOCK SMS ONLY: real OTPs are owned by Admin; never log them in this gateway.
      if (process.env.NODE_ENV !== "production") logger.info({ trialRequestId: id, otp: "123456" }, "Mock trial SMS");
      return { trialRequestId: id, otpVerified: false, provisioningStatus: "OTP Sent", mobile: formattedMobile, phoneCode: checked.phoneCode };
    }
    if (path === "/trial-requests/verify-otp") {
      this.rate("otp", 20, 600_000);
      const b = body as { trialRequestId: string; otp: string }, trial = this.trials.get(b.trialRequestId);
      if (!trial) missing();
      if (!trial.verified) {
        if (trial.until <= Date.now()) throw new AdminFault(400, "OTP_EXPIRED", "The OTP expired. Request another.");
        if (trial.wrong >= 5) throw new AdminFault(429, "RATE_LIMIT", "Request a new OTP before trying again.");
        if (trial.otp !== b.otp) {
          if (++trial.wrong >= 5) throw new AdminFault(429, "RATE_LIMIT", "Request a new OTP before trying again.");
          throw new AdminFault(400, "OTP_INVALID", "That OTP is not correct.");
        }
        trial.verified = true;
      }
      return { trialRequestId: b.trialRequestId, verified: true, provisioningStatus: "Pending BD Review" };
    }
    const resend = path.match(/^\/trial-requests\/([^/]+)\/resend-otp$/);
    if (resend) {
      this.rate("otp", 20, 600_000);
      const trial = this.trials.get(resend[1]); if (!trial) missing();
      if (trial.verified) invalid("trialRequestId", "This request is already verified.");
      const remaining = (trial.sent.at(-1) ?? 0) + 30_000 - Date.now();
      if (remaining > 0) throw new AdminFault(429, "RATE_LIMIT", "Wait 30 seconds before resending.", {}, undefined, String(Math.ceil(remaining / 1000)));
      this.rate(`resend:${trial.input.mobile}`, 3, 3_600_000);
      this.rate(`mobile:${trial.input.mobile}`, 5, 3_600_000);
      const previousOtp = trial.otp;
      do { trial.otp = String(randomInt(100000, 1000000)); } while (trial.otp === previousOtp);
      trial.until = Date.now() + 300_000; trial.wrong = 0; trial.sent.push(Date.now());
      if (process.env.NODE_ENV !== "production") logger.info({ trialRequestId: resend[1], otp: trial.otp }, "Mock trial SMS");
      return { trialRequestId: resend[1], otpVerified: false, provisioningStatus: "OTP Sent", mobile: trial.formattedMobile, phoneCode: trial.phoneCode };
    }
    if (path === "/orders" && method === "POST") {
      this.rate("orders", 60, 60_000);
      return this.createOrder(body as AdminOrderInput, options.idempotencyKey);
    }
    const verify = path.match(/^\/orders\/([^/]+)\/payment\/verify$/);
    if (verify) return this.pay(verify[1], body as AdminPaymentInput, options.idempotencyKey);
    const read = path.match(/^\/orders\/([^/]+)$/);
    if (read) return this.orders.get(read[1])?.state ?? missing();
    if (path === "/portal/login") {
      this.rate("login", 20, 900_000);
      const b = body as AdminLoginInput;
      const user = [...this.users.values()].find(u => u.email.toLowerCase() === b.email.toLowerCase());
      if (user && user.lockedUntil > Date.now()) throw new AdminFault(401, "AUTH_FAILED", "Account temporarily locked. Try again in 15 minutes.");
      if (!user || user.status !== "Active" || !matches(b.password, user.hash)) {
        if (user && ++user.failures >= 5) { user.lockedUntil = Date.now() + 900_000; user.failures = 0; }
        throw new AdminFault(401, "AUTH_FAILED", "Incorrect email or password.");
      }
      user.failures = 0; user.lastLoginAt = ist(); return this.session(user);
    }
    if (path === "/portal/refresh-token" || path === "/portal/logout") {
      const b = body as { refreshToken: string }, record = this.refreshes.get(b.refreshToken);
      if (path.endsWith("/logout")) { if (record) record.used = true; return { ok: true }; }
      this.rate("refresh", 20, 900_000);
      const user = record ? this.users.get(record.userId) : undefined;
      if (!record || !user || record.used || record.until <= Date.now() || user.status !== "Active") {
        if (record?.used) for (const r of this.refreshes.values()) if (r.userId === record.userId) r.used = true;
        throw new AdminFault(401, "AUTH_FAILED", "Your session expired. Please sign in.");
      }
      record.used = true; return this.session(user);
    }
    if (path === "/track/events") return { accepted: true };
    const isAdmin = ["/portal/subscription/renew", "/portal/users", "/portal/users/invite"].includes(path);
    const user = this.account(options.accessToken, isAdmin), company = this.currentCompany(user);
    if (path === "/portal/me") return { user: this.safeUser(user), company } satisfies AdminAccount;
    const hrmsPortalUrl = company.hrmsSetupStatus === "Ready" ? this.hrmsUrls.get(company.id) ?? null : null;
    if (path === "/portal/hrms-status") return { hrmsSetupStatus: company.hrmsSetupStatus, hrmsPortalUrl };
    if (path === "/portal/subscription" && !company.package) missing();
    if (path === "/portal/subscription") return {
      subscriptionId: company.id, package: company.package!, billingCycle: company.billingCycle!,
      startDate: company.startDate!, endDate: company.endDate!, status: company.status!,
      hrmsSetupStatus: company.hrmsSetupStatus, hrmsPortalUrl,
    } satisfies AdminSubscription;
    if (path === "/portal/subscription/renew") {
      if (!company.package) missing();
      const pkg = mockPackages.find(p => p.name === company.package);
      if (!pkg) invalid("subscription", "This subscription cannot be renewed.");
      return this.createOrder({ packageId: pkg.id, billingCycle: ({ monthly: 0, quarterly: 1, halfyearly: 2, annual: 3 } as const)[company.billingCycle!],
        employeeCount: company.employeeCount, companyName: company.name, contactName: user.name, email: user.email, password: "Renewal123" }, undefined, company.id);
    }
    if (path === "/portal/invoices") return [...this.invoices.values()].filter(i => i.companyId === company.id)
      .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)).map(({ companyId: _id, ...invoice }) => invoice);
    const receipt = path.match(/^\/portal\/invoices\/([^/]+)\/pdf$/);
    if (receipt) {
      const invoice = this.invoices.get(receipt[1]);
      if (!invoice || invoice.companyId !== company.id) missing();
      const order = this.orders.get(invoice.orderId);
      const values: Record<string, string | number> = {
        "Receipt number": invoice.invoiceNumber, "Date (IST)": new Date(invoice.issuedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
        Company: company.name, Plan: company.package ?? "", Cycle: company.billingCycle ?? "",
        Employees: company.employeeCount, Type: order?.renewalCompany ? "Renewal" : "New registration",
        "Order reference": invoice.orderId, "Payment reference": order?.paymentId ?? "Mock fixture",
        "Plan price": invoice.gross, Discount: invoice.discount, "Amount before GST": invoice.gross - invoice.discount,
        GST: invoice.gst, "Total paid (INR)": invoice.total,
        ...(order?.input.gstin ? { GSTIN: order.input.gstin } : {}),
      };
      return `<!doctype html><html><head><meta charset="utf-8"><title>Payment receipt</title></head><body><h1>Payment receipt</h1><p>Not a tax invoice.</p><dl>${Object.entries(values).map(([k, v]) => `<dt>${escapeHtml(k)}</dt><dd>${escapeHtml(String(v))}</dd>`).join("")}</dl></body></html>`;
    }
    if (path === "/portal/users") return [...this.users.values()].filter(u => u.companyId === company.id).map(u => this.safeUser(u));
    if (path === "/portal/users/invite") {
      const b = body as AdminInviteInput;
      if (this.emailExists(b.email)) throw new AdminFault(409, "EMAIL_EXISTS", "An account with this email already exists.");
      const invited: User = { id: randomUUID(), companyId: company.id, name: b.name, email: b.email.toLowerCase(),
        role: b.role, status: "Invited", hash: passwordHash(randomUUID()), failures: 0, lockedUntil: 0, lastLoginAt: null };
      this.users.set(invited.id, invited); return this.safeUser(invited);
    }
    missing();
  }
}
