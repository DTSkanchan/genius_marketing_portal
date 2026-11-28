/**
 * Deterministic visual-only responses. Imported only by the comparison harness;
 * no application dev flag, credentials, browser demo store, or production path.
 */
export const company = {
  companyId: 'visual-company', name: 'Portal Demo Company', industry: 'Technology',
  country: 'India', state: 'West Bengal', city: 'Kolkata', employeeCount: 10,
  packageId: 'pkg-starter', packageName: 'Starter', billingCycle: 'quarterly',
  startDate: '2026-10-27T00:00:00.000Z', endDate: '2027-01-27T00:00:00.000Z',
  status: 'Active', hrmsSetupStatus: 'Under Review', hrmsPortalUrl: null,
};
export const user = {
  userId: 'visual-admin', companyId: company.companyId, name: 'Demo Admin',
  email: 'portal.demo.1791925716@example.com', role: 'company_admin', status: 'Active',
};
export async function installPortalFixture(page) {
  await page.addInitScript(() => sessionStorage.setItem('genius_portal_token', 'visual-harness-only'));
  const responses = {
    '/api/portal/me': { user, company },
    '/api/portal/subscription': company,
    '/api/portal/invoices': [{
      invoiceId: 'INV-DEMO-001', orderId: 'visual-order', companyId: company.companyId,
      issuedAt: company.startDate, gross: 1350, discount: 0, gst: 243, total: 1593, status: 'Paid',
    }],
    '/api/portal/users': [user],
    '/api/public/packages': [{
      id: 'pkg-starter', name: 'Starter', modules: ['Core HR', 'Attendance'],
      prices: {monthly:49,quarterly:45,annual:39}, features: [], isPopular: false,
    }],
  };
  await page.route('**/api/**', async route => {
    const payload = responses[new URL(route.request().url()).pathname];
    if (payload) return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(payload)});
    return route.continue();
  });
}
