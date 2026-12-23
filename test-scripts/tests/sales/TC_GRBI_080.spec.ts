// TC_GRBI_080: Template listing offers 'Thermal' as predefined design for Supermarket and 'Full-Page' for Billing   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screen as read live (lib/invoiceDesign.ts, FE_ID_016-018; helpers lib/invoiceTemplateSteps.openTemplates / names /
// showMore): /print-template 'Template Customize', document type 'Sale Bill', cards .card.print-thumb in the
// 'Predefined Template' area, name in .card-footer. 'Show More' is TODO live in that helper.
// Code (refs): template-listing.component.ts setTemplateAsPerBusinessType - supermarket -> 'Thermal', billing -> 'Full-Page'.
// Test data: none made. Companies QA GST Grocery (Supermarket / Grocery, type 17) and QA Billing General (Billing, type 3).
// Not destructive: only looks at the template listing.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as it from '../../lib/invoiceTemplateSteps';

const CASES = [
  { co: 'QA GST Grocery', only: 'Thermal' },
  { co: 'QA Billing General', only: 'Full-Page' },
];

test("Template listing offers 'Thermal' as predefined design for Supermarket and 'Full-Page' for Billing → QA GST Grocery → Invoice Template, Sale Bill → predefined: only Thermal → Show More: the other predefined designs → QA Billing General → predefined: only Full-Page → Show More: the others",
  { tag: ['@TC_GRBI_080', '@p2', '@sales', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_080', createsData: false });

  for (const [n, c] of CASES.entries()) {
    const pre = n === 0 ? '' : '6. Switch to QA Billing General and repeat: ';
    let before: string[] = [];

    await test.step(`${pre}1. Log in and open ${c.co}`, async () => {
      await app.useCompany(c.co);
      await os.home(app);
    });

    await test.step(`${pre}2-3. Open Template Management > Invoice Template (route /print-template); choose document type Sale Bill (the design-card listing opens)`, async () => {
      await it.openTemplates(app, 'Sale Bill');
    });

    await test.step(`${pre}4. Look at the 'Predefined' design cards`, async () => {
      await app.screenshot(`TC_GRBI_080_${c.only}_before`);
      if (app.failed) return;
      before = await it.names(app.page, 'predef');
      await app.note(`${c.co}: predefined before Show More: ${JSON.stringify(before)}`);
      expect.soft(before, `${c.co}: predefined list shows only '${c.only}' before Show More`).toEqual([c.only]);
    });

    await test.step(`${pre}5. Click 'Show More' and look again`, async () => {
      const clicked = await it.showMore(app);
      await app.screenshot(`TC_GRBI_080_${c.only}_after`);
      if (app.failed) return;
      const after = await it.names(app.page, 'predef');
      await app.note(`${c.co}: Show More ${clicked ? 'clicked' : 'NOT offered'}; predefined after: ${JSON.stringify(after)}`);
      expect.soft(clicked, `${c.co}: 'Show More' is offered`).toBe(true);
      expect.soft(after.length, `${c.co}: 'Show More' reveals the other predefined designs`).toBeGreaterThan(before.length);
      expect.soft(after, `${c.co}: '${c.only}' stays in the list`).toContain(c.only);
    });
  }

  await os.home(app);
  expect(test.info().errors, 'predefined design listing as the sheet').toHaveLength(0);
});
