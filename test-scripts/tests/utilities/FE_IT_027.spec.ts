// FE_IT_027: Predefined designs in Grocery/Billing hide Batch and Expiry and widen Item name   (P2, Functional)
// Expected: no Batch and no Expiry columns; Item name column wider by their widths.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA Grocery. Code: design-one.component.ts:957-979. The 'wider Item name' is read in the editor as the width of the
// Item column header compared with the same template in QA GST Chemist (where Batch/Expiry are shown).
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

// TODO live: header cells of the item table in the editor preview, and the predefined card available in both companies
const headers = (page: import('@playwright/test').Page) => page.locator('ngb-modal-window #template-parent th').evaluateAll((ths) =>
  ths.filter((t) => (t as HTMLElement).offsetWidth > 0).map((t) => ({ t: ((t as HTMLElement).innerText || '').trim(), w: (t as HTMLElement).getBoundingClientRect().width })));

test('Grocery predefined design hides Batch and Expiry → QA Grocery → Invoice Template → Sale Bill → predefined design → no Batch, no Expiry, Item column wider → sale bill → Preview: no Batch, no Expiry',
  { tag: ['@FE_IT_027', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_027', createsData: true });
  const page = app.page;
  // Reference: the item column of 'Full-Page' in QA GST Chemist (Batch and Expiry shown)
  await id.enterCompany(app, tpl.COMPANY);
  await tpl.openTemplates(app, 'Sale Bill');
  await tpl.showMore(app);
  await tpl.customise(app, 'predef', 'Full-Page');
  const ref = await headers(page);
  await id.closeEditor(app);
  // 1. QA Grocery: the predefined design
  await id.enterCompany(app, 'QA Grocery');
  await tpl.openTemplates(app, 'Sale Bill');
  await tpl.showMore(app);
  await tpl.customise(app, 'predef', 'Full-Page');
  const gro = await headers(page);
  await app.screenshot('FE_IT_027_editor');
  await id.closeEditor(app);
  await app.note(`Headers QA GST Chemist: ${JSON.stringify(ref)} | QA Grocery: ${JSON.stringify(gro)}`);
  expect(gro.map((h) => h.t).join(' | '), 'no Batch column').not.toMatch(/batch/i);
  expect(gro.map((h) => h.t).join(' | '), 'no Expiry column').not.toMatch(/exp/i);
  const item = (l: { t: string; w: number }[]) => l.find((h) => /item|product|description/i.test(h.t))?.w ?? 0;
  const gone = ref.filter((h) => /batch|exp/i.test(h.t)).reduce((s, h) => s + h.w, 0);
  expect(item(gro), 'Item name column wider than in a batch trade').toBeGreaterThan(item(ref));
  expect.soft(Math.abs(item(gro) - item(ref) - gone), 'wider by the Batch + Expiry widths').toBeLessThan(5);
  // 2. Save a bill and Preview with the predefined design
  await tpl.groceryBill(app, { qty: 1 });
  const text = await tpl.previewSelected(app);
  await app.screenshot('FE_IT_027_preview');
  expect(tpl.flat(text), 'no Batch in the print').not.toMatch(/\bbatch\b/i);
  expect(tpl.flat(text), 'no Expiry in the print').not.toMatch(/\bexp(iry)?\b/i);
  await tpl.leavePrint(app);
});
