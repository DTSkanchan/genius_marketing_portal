import { expect, test, type Page } from '@playwright/test';

const themes = [
  {
    key: 'prism',
    chooserName: 'Explore Prism Core theme',
    path: '/prism',
    heading: /Transform Your HR Operations/,
  },
  {
    key: 'kaleido',
    chooserName: 'Explore Kaleido Bloom theme',
    path: '/kaleido',
    heading: /Workforce magic/,
  },
  {
    key: 'human',
    chooserName: 'Explore Human Stories theme',
    path: '/human-stories',
    heading: /Empower your people/,
  },
] as const;

const packages = [
  {
    id: 'starter',
    name: 'Starter',
    tier: 'starter',
    publicDescription: 'For growing teams',
    prices: { monthly: 999, quarterly: 2699, annual: 9590 },
    employeeLimits: '50',
    supportLevel: 'Email',
    comparisonHighlights: ['Core HR'],
    isPubliclyListed: true,
    marketingBadges: ['Best for small teams'],
  },
  {
    id: 'enterprise',
    name: 'Custom Enterprise',
    tier: 'custom',
    publicDescription: 'For complex organizations',
    prices: { monthly: 0, quarterly: 0, annual: 0 },
    employeeLimits: 'Unlimited',
    supportLevel: 'Dedicated',
    comparisonHighlights: ['Custom integrations'],
    isPubliclyListed: true,
    marketingBadges: ['Talk to sales'],
  },
];

async function mockPackages(page: Page) {
  await page.route('**/api/public/packages', (route) =>
    route.fulfill({ json: packages }),
  );
}

async function expectTheme(page: Page, theme: string) {
  await expect(page.locator('html')).toHaveClass(new RegExp(`theme-${theme}`));
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('genius-theme')))
    .toBe(theme);
}

async function useMobileNavigation(page: Page, destination: string) {
  await page.getByRole('button', { name: 'Open navigation menu' }).click();
  await page
    .locator('header')
    .getByRole('link', { name: destination, exact: true })
    .click();
}

test.beforeEach(async ({ page }) => {
  await mockPackages(page);
});

for (const theme of themes) {
  test(`chooser selects ${theme.key} and keeps it on shared pages`, async ({
    page,
  }, testInfo) => {
    await page.goto('/chooser');
    await page.getByRole('button', { name: theme.chooserName }).click();

    await expect(page).toHaveURL(new RegExp(`${theme.path}$`));
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      theme.heading,
    );
    await expectTheme(page, theme.key);

    if (testInfo.project.name === 'mobile') {
      await useMobileNavigation(page, 'Pricing');
    } else {
      await page
        .locator('header nav')
        .getByRole('link', { name: 'Pricing', exact: true })
        .click();
    }

    await expect(page).toHaveURL(/\/pricing$/);
    await expectTheme(page, theme.key);
    await page.reload();
    await expect(page.getByRole('heading', { name: /transparent pricing/i })).toBeVisible();
    await expectTheme(page, theme.key);
  });

  test(`direct ${theme.key} link activates and persists the theme`, async ({
    page,
  }) => {
    await page.goto(theme.path);

    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      theme.heading,
    );
    await expectTheme(page, theme.key);
    await page.reload();
    await expectTheme(page, theme.key);
  });
}

test('desktop pricing routes custom and purchasable plans correctly', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Covered by the desktop navigation journey.');
  await page.goto('/prism');
  await page
    .locator('header nav')
    .getByRole('link', { name: 'Pricing', exact: true })
    .click();

  const starterCard = page.getByRole('heading', { name: 'Starter' }).locator('..').locator('..');
  await expect(starterCard.getByRole('link', { name: 'Get Started' })).toHaveAttribute(
    'href',
    '/checkout?packageId=starter&cycle=annual',
  );

  await page.getByRole('button', { name: 'Monthly', exact: true }).click();
  await expect(starterCard.getByRole('link', { name: 'Get Started' })).toHaveAttribute(
    'href',
    '/checkout?packageId=starter&cycle=monthly',
  );

  const customCard = page
    .getByRole('heading', { name: 'Custom Enterprise' })
    .locator('..')
    .locator('..');
  await expect(customCard.getByRole('link', { name: 'Contact Sales' })).toHaveAttribute(
    'href',
    '/contact',
  );
});

test('mobile pricing navigation preserves checkout parameters', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'Covered by the mobile navigation journey.');
  await page.goto('/human-stories');
  await useMobileNavigation(page, 'Pricing');
  await page.getByRole('button', { name: 'Quarterly', exact: true }).click();

  const starterCard = page.getByRole('heading', { name: 'Starter' }).locator('..').locator('..');
  await expect(starterCard.getByRole('link', { name: 'Get Started' })).toHaveAttribute(
    'href',
    '/checkout?packageId=starter&cycle=quarterly',
  );
  await expectTheme(page, 'human');
});