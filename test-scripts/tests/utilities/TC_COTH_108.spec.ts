// TC_COTH_108: Other Products page shows product cards with Explore More   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screen: route /other/other-product (OthersComponent, others.component.ts:20-101; backend/knowledge/extra/masters_b.yaml
// 'Other Products'). Card names from the sheet; a card is the smallest block that holds its name and an 'Explore More'.
// Names are compared without spaces and case ('Marg Mart' = 'MargMart').
// QUESTION: code-kb names the tiles 'Payroll Software', 'Marg Analytics BETA', 'Your Personal Ecommerce Portal (MargMart)',
// 'API', 'Marg Labz'; the sheet's 'Open API' / 'Data Sharing' may read differently on screen - the sheet's names are asserted.
// Company: QA GST Billing General (os.COMPANY; the sheet's 'any QA company, e.g. QA Billing General').
// Test data: none. Not destructive (only reads the page, never clicks Explore More).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const CARDS = ['Payroll', 'Data Sharing', 'Marg Mart', 'MargLabz', 'Open API', 'Marg Analytics'];

test('Other Products page shows product cards with Explore More',
  { tag: ['@TC_COTH_108', '@p3', '@utilities', '@other_products'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_108', createsData: false });

  await test.step('1. Log in and open the company', async () => {
    await app.useCompany(os.COMPANY);
    await os.home(app);
  });

  await test.step("2. Click the left menu 'Other Products' (URL /other/other-product)", async () => {
    await app.goto('/other/other-product', { note: 'Other Products' });
    await app.sleep(4);
    expect(app.page.url(), 'the Other Products page is open').toMatch(/\/other-product/);
  });

  await test.step('3. Read the cards', async () => {
    if (app.failed) return;
    await app.screenshot('TC_COTH_108');
    // per card: the smallest element that contains the card name AND an 'Explore More' control
    const cards = await app.page.evaluate((names) => {
      const norm = (s: string) => s.replace(/\s+/g, '').toLowerCase();   // 'Marg Mart' = 'MargMart'
      const all = [...document.querySelectorAll('body *')] as HTMLElement[];
      return names.map((n) => {
        const hits = all.filter((e) => e.getClientRects().length && norm(e.innerText || '').includes(norm(n))
          && /explore more/i.test(e.innerText || '') && (e.innerText.match(/explore more/gi) || []).length === 1);
        return { name: n, found: hits.length > 0 };
      });
    }, CARDS);
    await app.note(`cards: ${JSON.stringify(cards)}`);
    for (const c of cards) {
      expect(c.found, `card '${c.name}' is shown with its own 'Explore More' button`).toBe(true);
    }
    const explore = await app.page.getByText(/^\s*Explore More\s*$/i).count();
    expect(explore, "one 'Explore More' per card (at least 6)").toBeGreaterThanOrEqual(CARDS.length);
  });

  await os.home(app);
});
