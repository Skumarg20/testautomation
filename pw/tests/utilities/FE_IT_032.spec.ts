// FE_IT_032: Predefined templates offer no Delete or Export; only custom ones do   (P3, Negative)
// Expected: Delete and Export only on Custom Template cards.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist. A custom card QA_IT_Copy_<run> is made so the Custom side has one (deleted at the end).
// Delete = button[title="Delete"] (read live, FE_ID); TODO live: the Export control of a card (title 'Export' assumed).
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const DEL = '[title="Delete"]';
const EXP = '[title="Export"], [title="Export Template"]';

test('Delete and Export only on custom cards → Invoice Template → Sale Bill → Show More → predefined cards: no Delete, no Export → custom card: Delete and Export',
  { tag: ['@FE_IT_032', '@p3', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_032', createsData: true });
  const page = app.page;
  const name = tpl.runName('QA_IT_Copy');
  await id.enterCompany(app, tpl.COMPANY);
  try {
    // 1. Invoice Template > Sale Bill
    await tpl.openTemplates(app, 'Sale Bill');
    await tpl.ensureCopy(app, 'Chemist Billing', name, 'QA TAX INVOICE');
    await tpl.openTemplates(app, 'Sale Bill');
    await tpl.showMore(app);
    // 2. Delete / Export on predefined and on custom cards
    const pre = page.locator(id.PREDEF_AREA).locator('.card.print-thumb');
    expect(await pre.count(), 'predefined cards listed').toBeGreaterThan(0);
    expect(await pre.locator(DEL).count(), 'no Delete on predefined cards').toBe(0);
    expect(await pre.locator(EXP).count(), 'no Export on predefined cards').toBe(0);
    const mine = tpl.card(page, 'custom', name).first();
    await mine.hover();
    expect(await mine.locator(DEL).count(), 'Delete on the custom card').toBeGreaterThan(0);
    expect(await mine.locator(EXP).count(), 'Export on the custom card').toBeGreaterThan(0);
    await app.screenshot('FE_IT_032');
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', name);
  }
});
