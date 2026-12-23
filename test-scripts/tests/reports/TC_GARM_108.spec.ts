// TC_GARM_108: Print Barcode format window for garments offers Garment_Parameter_38_38   (P3)
// Source: test-cases/trades/trade_garment.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below,
// word for word, and the expected results).
// Company QA Garment; item QA_Shirt (the company's parameter item with stock, backend/config/qa_data.json): the test is
// BLOCKED as missing data when it is not in the Select Item list (bc.itemWise). Nothing is created or printed: the format
// window is only read and closed with 'Esc Close' (its 'P Print' is never pressed).
// Settings preconditions (Parameters wise Inventory = Yes; Barcode Required = Parameter wise) are the QA Garment baseline
// and are not changed here.
// Steps: lib/barcodeSteps.ts (Print Barcode screen, Item Wise picker, 'P Print', format window), as utilities/FE_BT_010.
// QUESTION: the sheet's "22 templates" is the count of its reference company; the count here is logged, not asserted.
// Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ors from '../../lib/outstandingReportSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as bc from '../../lib/barcodeSteps';
import { pickOrCreateSupplier } from '../../lib/testData';
import { dmy, today } from '../../lib/render';
void fs; void omore; void pickOrCreateSupplier;

test('Print Barcode format window for garments offers Garment_Parameter_38_38',
  { tag: ['@TC_GARM_108', '@p3', '@reports', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_108', createsData: false });
  const FORMAT_WIN = 'xpath=(//ngb-modal-window[.//button[contains(normalize-space(),"Preview")]])[last()]';
  const winButton = (name: string) => `${FORMAT_WIN}//button[normalize-space()="${name}"]`;

  await test.step('1. Log in and open company QA Garment', async () => {
    await app.useCompany(bc.GARMENT);
  });

  await test.step("2. In the top search type 'print bar' and open 'Print Barcode' (heading 'Barcode Printing', store Main Store)", async () => {
    await bc.openPrintBarcode(app);
    await app.assertText('Barcode Printing');
    await app.assertText('Main Store');
  });

  await test.step('3. Print Criteria: Item Wise, tick QA_Shirt, Ok', async () => {
    await bc.itemWise(app, [bc.SHIRT]);
    const rows = await bc.gridRows(app);
    expect(rows.filter((r) => bc.col(r, 'Product', 'Item') === bc.SHIRT).length, 'QA_Shirt rows are in the grid').toBeGreaterThan(0);
  });

  await test.step("4. Press 'P Print' - the 'Print Barcode' format window opens", async () => {
    await bc.pressPrint(app);
    bc.guard(app);
    expect(await bc.formatOpen(app), "the 'Print Barcode' format window is open").toBe(true);
  });

  await test.step('5. Open the Select Format list and look for Garment_Parameter_38_38', async () => {
    const f = await bc.formats(app);
    await app.note(`Select Format offers ${f.options.length} templates (the sheet's reference company: 22)`);
    await app.screenshot('TC_GARM_108_formats');
    expect(f.options.length, 'Select Format lists the templates').toBeGreaterThan(0);
    expect(f.options, 'and includes Garment_Parameter_38_38').toContain(bc.GARMENT_TEMPLATE);
    for (const b of ['F Preview', 'Esc Close', 'P Print']) await app.assertVisible(winButton(b), { note: `Window shows ${b}` });
  });

  await test.step('6. Press Esc Close', async () => {
    const pages = app.page.context().pages().length;
    const since = await bc.mark(app);
    await app.click(winButton('Esc Close'), { insideModal: true, note: 'Esc Close' });
    await app.sleep(2);
    bc.guard(app);
    expect(await bc.formatOpen(app), 'Esc Close closes the format window').toBe(false);
    expect(app.page.context().pages().length, 'no print preview / tab opened').toBe(pages);
    expect(await bc.said(app, since), 'closed without printing').not.toMatch(/print(ed|ing)? (success|done)|sent to printer/i);
    await app.assertText('Barcode Printing');
  });

  await bc.home(app);
});
