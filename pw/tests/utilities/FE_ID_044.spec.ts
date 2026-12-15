// FE_ID_044: Predefined design opened in a Grocery/Billing company hides Batch and Expiry and widens Item name   (P2, Functional)
// Expected: Batch and Expiry are hidden and their widths are added to Item name, in the editor and in the print.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Invoice Template)
// Companies QA GST Grocery (Supermarket) and QA GST Billing General; predefined Sale Bill design 'Full-Page' (else the
// first predefined card). Step 3 'save a copy; print': copy QA_ID_Trade_Copy, Manage Invoice Layout > Sale > Bill =
// Invoice Template / the copy (put back per company), print the newest sale bill of the company from the Sale Bill list.
// 'Widths added to Item name': the Item name width box is compared with the widths the same predefined design shows in
// QA GST Chemist (a chemist design keeps Batch / Expiry): Item(grocery) = Item(chemist) + Batch(chemist) + Expiry(chemist).
// TODO live: the width boxes of the Item table tab ('#itemtable .cdk-drag' row + number input), the column captions
// ('Product' / 'Item Name', 'Batch', 'Exp'); the 'Full-Page' card name in each trade.
import { test, expect } from '../../lib/fixtures';
import type { Page } from '@playwright/test';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const COPY = 'QA_ID_Trade_Copy';
const ITEM = /Item|Product|Description/i;
const BATCH = /^\s*Batch/i;
const EXPIRY = /^\s*Exp/i;

async function width(page: Page, col: RegExp): Promise<number | null> {
  const row = page.locator('ngb-modal-window #itemtable .cdk-drag').filter({ hasText: col }).first();
  if (!(await row.count())) return null;
  const v = await row.locator('input[type="number"], input[type="text"]').last().inputValue().catch(() => '');
  return v === '' ? null : Number(v);
}
const headers = async (page: Page) => (await page.locator('ngb-modal-window #innerHTMLParent th').allInnerTexts()).map((s) => s.trim());

test('Grocery/Billing predefined design → QA GST Chemist reference widths → QA GST Grocery → Invoice Template → Sale Bill → pencil on Full-Page → no Batch / Expiry columns, Item name width = item + batch + expiry → save copy → print → no Batch / Expiry → same in QA GST Billing General',
  { tag: ['@FE_ID_044', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_044', createsData: true });
  const page = app.page;

  // reference: the predefined design in a chemist company keeps Batch and Expiry
  await id.enterCompany(app, 'QA GST Chemist');
  await id.openSaleBillTemplates(app);
  const card = await ids.editPredefined(app, /Full\s*-?\s*Page/i).catch(async () => ids.editPredefined(app));
  await ids.editorTab(app, '#itemtable');
  const ref = { item: await width(page, ITEM), batch: await width(page, BATCH), expiry: await width(page, EXPIRY) };
  await app.note(`Reference widths in QA GST Chemist (${card}): ${JSON.stringify(ref)}`);
  await id.closeEditor(app);

  for (const company of ['QA GST Grocery', 'QA GST Billing General']) {
    await id.enterCompany(app, company);
    try {
      // 1-2. Pencil on the predefined design: Batch / Expiry hidden, Item name wider
      await id.openSaleBillTemplates(app);
      await id.deleteCustomCards(app, COPY);
      await ids.editPredefined(app, card);
      await ids.editorTab(app, '#itemtable');
      const h = await headers(page);
      const item = await width(page, ITEM);
      await app.note(`${company}: header [${h.join(' | ')}], Item width ${item}`);
      await app.screenshot(`FE_ID_044_${company.replace(/\s+/g, '_')}`);
      expect(h.some((x) => BATCH.test(x)), `${company}: Batch is hidden in the editor`).toBe(false);
      expect(h.some((x) => EXPIRY.test(x)), `${company}: Expiry is hidden in the editor`).toBe(false);
      if (ref.item !== null && ref.batch !== null && ref.expiry !== null && item !== null) {
        expect(item, `${company}: Item name width = item + batch + expiry`).toBe(ref.item + ref.batch + ref.expiry);
      } else {
        throw new Error(`${company}: a width box was not found (TODO live): reference ${JSON.stringify(ref)}, item ${item}`);
      }

      // 3. Save a copy; print a sale bill > Preview
      await ids.saveAndClose(app, COPY);
      await id.useBillLayout(app, 'template', COPY);
      await ids.printFromSaleList(app);
      const text = await ids.previewOpen(app, COPY);
      await app.screenshot(`FE_ID_044_print_${company.replace(/\s+/g, '_')}`);
      await id.closePrint(app);
      expect(text, `${company}: no Batch column in the print`).not.toMatch(/\bBatch\b/i);
      expect(text, `${company}: no Expiry column in the print`).not.toMatch(/\bExp(iry|\.)?\b/i);
    } finally {
      await id.putBackBillLayout(app);
    }
  }
});
