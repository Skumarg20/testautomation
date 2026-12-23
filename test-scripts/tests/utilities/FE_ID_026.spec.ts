// FE_ID_026: Drag to reorder item-table columns; Amount and Sr. No. cannot be moved; the print follows the new order   (P2, Functional)
// Expected: Qty and Rate swap in the editor preview header and every body row; Amount (and the index column) never move;
//           the printed bill shows the swapped order.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Invoice Template)
// Company QA GST Chemist. Preconditions: custom design QA_ID_Cols_01 (made when missing); Invoice Format = Invoice
// Template (= Manage Invoice Layout > Sale > Bill = Invoice Template / QA_ID_Cols_01; put back at the end).
// TODO live: the draggable column rows of the Item table tab are assumed to be '#itemtable .cdk-drag' with the column
// caption as text; the preview header cells '#innerHTMLParent th'. Captions 'Qty' / 'Rate' / 'Amount' / 'Sr' as printed.
import { test, expect } from '../../lib/fixtures';
import type { Page } from '@playwright/test';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const NAME = 'QA_ID_Cols_01';
const headers = async (page: Page) => (await page.locator('ngb-modal-window #innerHTMLParent th').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
const at = (h: string[], re: RegExp) => h.findIndex((x) => re.test(x));
const QTY = /^qty\.?$|^quantity$/i;
const RATE = /^rate$/i;
const AMOUNT = /^amount$/i;
const SR = /^(sr\.?\s*(no\.?)?|s\.?\s*no\.?|#)$/i;

async function drag(app: import('../../lib/app').App, from: RegExp, to: RegExp): Promise<void> {
  const page = app.page;
  const rows = page.locator('ngb-modal-window #itemtable .cdk-drag');
  const src = rows.filter({ hasText: from }).first();
  const dst = rows.filter({ hasText: to }).first();
  const a = await src.boundingBox();
  const b = await dst.boundingBox();
  if (!a || !b) throw new Error(`Item table: column row ${from} or ${to} is not on screen (TODO live: drag rows selector)`);
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2 + 5, { steps: 3 });
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 15 });
  await page.mouse.up();
  await app.sleep(1.5);
}

test('Reorder item-table columns → Invoice Template → Sale Bill → pencil on QA_ID_Cols_01 → Item table → drag Qty onto Rate → swapped in preview → drag Amount → does not move; Sr. No. stays first → Save → print a sale bill with QA_ID_Cols_01 → printed order swapped',
  { tag: ['@FE_ID_026', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_026', createsData: true });
  const page = app.page;
  await id.enterCompany(app);
  try {
    await id.openSaleBillTemplates(app);
    await ids.ensureCustom(app, NAME);

    // 1. Pencil on QA_ID_Cols_01; Item table tab
    await ids.editCustom(app, NAME);
    await ids.editorTab(app, '#itemtable');
    const h0 = await headers(page);
    await app.note(`Header before: [${h0.join(' | ')}]`);
    expect(at(h0, QTY), 'Qty column is in the design').toBeGreaterThanOrEqual(0);
    expect(at(h0, RATE), 'Rate column is in the design').toBeGreaterThanOrEqual(0);

    // 2. Drag Qty onto Rate: the two swap in the header (and the body rows follow the header in the preview)
    await drag(app, QTY, RATE);
    const h1 = await headers(page);
    await app.note(`Header after Qty -> Rate: [${h1.join(' | ')}]`);
    expect(at(h1, QTY), 'Qty took the place of Rate').toBe(at(h0, RATE));
    expect(at(h1, RATE), 'Rate took the place of Qty').toBe(at(h0, QTY));
    // TODO live: body rows of the editor preview are sample rows; checked through the print below

    // 3. Try to drag Amount: Amount and the index column never move
    await drag(app, AMOUNT, QTY).catch(async (e) => app.note(`Amount drag: ${String(e).slice(0, 120)}`));
    const h2 = await headers(page);
    expect(at(h2, AMOUNT), 'Amount does not move').toBe(at(h1, AMOUNT));
    if (at(h0, SR) >= 0) expect(at(h2, SR), 'Sr. No. does not move').toBe(at(h0, SR));
    await app.screenshot('FE_ID_026_editor');

    // 4. Save; print a sale bill with QA_ID_Cols_01 > Preview
    await ids.saveAndClose(app, NAME);
    await id.useBillLayout(app, 'template', NAME);
    const p = await ids.billAndPreview(app, NAME);
    await app.screenshot('FE_ID_026_print');
    const flat = p.text.replace(/\s+/g, ' ');
    const iq = flat.search(/\bQty\b/i);
    const ir = flat.search(/\bRate\b/i);
    await app.note(`Printed header: Qty at ${iq}, Rate at ${ir}`);
    expect(iq >= 0 && ir >= 0, 'the print shows Qty and Rate').toBe(true);
    expect(iq < ir, 'the printed order follows the swap').toBe(at(h1, QTY) < at(h1, RATE));
  } finally {
    await id.putBackBillLayout(app);
  }
});
