// TC_UTIL_110: Open the template screen from Utilities & Tools; the Sale Bill template list shows the predefined   (P2; scenario TD-01)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: backend/knowledge/e2e_specs/template-designer.md (live 2026-10-09/10) and lib/invoiceTemplateSteps.ts / lib/invoiceDesign.ts
//   (cards .card.print-thumb, name in .card-footer, a[title="Customise"], button 'Set as Default', default card .checkmark).
// Utilities & Tools is opened by its route /mb/utillity-menu (the page the left-menu icon opens, masters_admin.yaml).
// Company: QA Billing General (sheet). Test data: none (read only).
// Safety: every template write (printtemplate/saveupdateprint, SetDefaultTemplate, deletetemplate) is recorded; the test fails
//   if the screen sent one ("Nothing is changed or saved").
// QUESTION: template-designer.md NEEDS DECISION 3 says a predefined default is not flagged in the list API; the sheet says the
//   default card shows a ✔ - asserted as the sheet says.
// Not destructive. Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Request } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const COMPANY = 'QA Billing General';
const PREDEFINED = ['Invoice-STD Light', 'Thermal', 'Thermal 3-Inch', 'Full-Page', 'Pharma Full Page', 'Chemist Billing', 'General Billing',
  'Landscape Full Page', 'Bill To Ship To', 'Parameter-Page', 'Invoice-STD Dark', 'Invoice-STD Vivid', 'Invoice-STD Grey', 'Para-Serial-Page'];
const WRITES = /printtemplate\/(saveupdateprint|SetDefaultTemplate|deletetemplate)/i;

async function utilities(app: App): Promise<void> {
  await app.goto('/mb/utillity-menu');
  await app.waitText('Invoice Template');
  await app.sleep(2);
}

test('Open the template screen from Utilities & Tools; the Sale Bill template list shows the predefined',
  { tag: ['@TC_UTIL_110', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_110', createsData: false });
  const page = app.page;
  const writes: string[] = [];
  const watch = (r: Request) => { if (WRITES.test(r.url())) writes.push(`${r.method()} ${r.url()}`); };
  page.context().on('request', watch);
  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await id.enterCompany(app, COMPANY);
    });

    await test.step('2. Click the "Utilities & Tools" icon in the left menu', async () => {
      await utilities(app);
    });

    await test.step('3. Click "Invoice Template" (Template Management group); the "Template Customize" screen opens (URL /print-template)', async () => {
      await app.click('xpath=(//*[normalize-space(text())="Invoice Template"])[1]', { note: 'Invoice Template' });
      await app.waitText('Template Customize');
      expect(page.url(), 'URL /print-template').toContain('/print-template');
    });

    await test.step('4. In the voucher-type list on the left click "Sale Bill"', async () => {
      await app.click('xpath=(//*[normalize-space(text())="Sale Bill"])[1]', { note: 'Sale Bill' });
      await app.waitText('Template Customize - Sale Bill');
      await app.sleep(4);
      await expect(page.getByText('Template Customize - Sale Bill').first(), 'screen title "Template Customize - Sale Bill"').toBeVisible();
    });

    await test.step('5. Look at the "Predefined Template" section (one card shown)', async () => {
      expect((await tpl.names(page, 'predef')).length, 'one predefined card before Show More').toBe(1);
    });

    await test.step('6. Click "Show More" and read the card names', async () => {
      expect(await tpl.showMore(app), '"Show More" is offered').toBe(true);
      const names = await tpl.names(page, 'predef');
      await app.note(`Predefined cards: ${names.join(', ')}`);
      for (const n of PREDEFINED) expect(names.map((x) => x.toLowerCase()), `predefined card ${n}`).toContain(n.toLowerCase());
      const cards = page.locator(id.PREDEF_AREA).locator('.card.print-thumb');
      const count = await cards.count();
      for (let i = 0; i < count; i++) {
        const c = cards.nth(i);
        const name = (await c.locator('.card-footer').innerText()).trim();
        expect(await c.locator('a[title="Customise"]').count(), `${name} has "Customise"`).toBeGreaterThan(0);
        if (await c.locator('.checkmark').count()) continue;
        expect(await c.getByRole('button', { name: /Set as\s+Default/i }).count(), `${name} has "Set as Default"`).toBeGreaterThan(0);
      }
    });

    await test.step('7. Find the card that carries the default check mark (✔)', async () => {
      await app.screenshot('TC_UTIL_110_cards');
      const def = await tpl.defaultCard(page);
      expect(def, 'one card carries the default check mark (✔)').not.toBeNull();
      const c = tpl.card(page, def!.area, def!.name).first();
      expect(await c.getByRole('button', { name: /Set as\s+Default/i }).count(), 'the default card has no "Set as Default" button').toBe(0);
      const marked = (await page.locator(id.PREDEF_AREA).locator('.card.print-thumb .checkmark').count())
        + (await page.locator(id.CUSTOM_AREA).locator('.card.print-thumb .checkmark').count());
      expect(marked, 'only one card is the default').toBe(1);
      expect(writes, 'Nothing is changed or saved').toEqual([]);
    });
  } finally {
    page.context().off('request', watch);
  }
  await id.toDashboard(page);
});
