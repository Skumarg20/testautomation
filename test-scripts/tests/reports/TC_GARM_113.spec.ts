// TC_GARM_113: Print Label = No on the agency disables barcode printing for its items   (P3)
// Source: test-cases/trades/trade_garment.yaml (draft, no robot steps) + backend/config/case_details.json (the sheet steps
// below, word for word). Twin: utilities/FE_BT_015 (same checks).
// Test data: the sheet's agency QA_Agency with Print Label = No, and QA_Shirt under it. The agency master's Print Label
// field is not recorded anywhere (design doc Generate_Barcode_v1.0.docx#1.4 only), so the script cannot set it; it checks
// that QA_Shirt's Company (agency) in the Item List is QA_Agency and fails the precondition otherwise.
// QUESTION: Print Label = No on QA_Agency cannot be read by the script (field not known); it must be set by hand.
// QUESTION (sheet, UNVERIFIED): HOW printing is refused is not known: not offered in Select Item, offered but no grid rows,
// or P Print opening no format window - each counts as "cannot be printed" (the step log records which one).
// Destructive: no (nothing is saved; the format window, if it opens, is closed without Print).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as osr from '../../lib/outstandingReportSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as bc from '../../lib/barcodeSteps';
import { dmy, today } from '../../lib/render';

// Print Barcode screen: lib/barcodeSteps (route /report/printbarcode with the top-search fallback of reports/TC_GARM_106,
// Print Criteria select#Type, picker window tick + Ok, grid read by header text, 'P Print' -> format window, 'F Preview'
// read as a PDF, Esc Close). The format window's Print is NEVER pressed: no label goes to a printer.

const CO = 'QA Garment';
const SHIRT = 'QA_Shirt';
const AGENCY = 'QA_Agency';

test('Print Label = No on the agency disables barcode printing for its items',
  { tag: ['@TC_GARM_113', '@p3', '@reports', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_113', createsData: false });
  let listed = false;
  let rows: bc.GridRow[] = [];
  let printOpened = false;
  let said = '';

  await test.step('1. Log in and open company QA Garment', async () => {
    await app.useCompany(CO);
    const agency = (await bc.itemListValue(app, SHIRT, 'Company')).trim();
    if (!app.failed) expect(agency, `precondition: QA_Shirt is under the agency ${AGENCY} (Print Label = No)`).toBe(AGENCY);
  });

  await test.step("2. In the top search type 'print bar' and open 'Print Barcode' (heading 'Barcode Printing', store Main Store)", async () => {
    await bc.openPrintBarcode(app);
  });

  await test.step('3. Print Criteria: Item Wise, search QA_Shirt', async () => {
    await bc.criteria(app, 'Item Wise');
    await app.waitText('Select Item');
    await app.sleep(2);
    listed = await bc.inPicker(app, SHIRT);
    await app.note(`QA_Shirt ${listed ? 'IS' : 'is NOT'} offered in Select Item`);
  });

  await test.step('4. Tick it and Ok (if listed)', async () => {
    if (!listed) return;
    await bc.tickInPicker(app, SHIRT);
    await bc.pickerOk(app);
    rows = (await bc.gridRows(app)).filter((r) => bc.col(r, 'Product') === SHIRT);
  });

  await test.step("5. Press 'P Print' if rows appeared; read the message", async () => {
    if (!rows.length) return;
    const t0 = await bc.mark(app);
    await bc.pressPrint(app);
    printOpened = await bc.formatOpen(app);
    said = await bc.said(app, t0);
    await app.note(`P Print: format window ${printOpened ? 'OPENED' : 'not opened'}; the app said: ${said || '(nothing)'}`);
  });

  await test.step('6. Esc Close', async () => {
    await app.screenshot('TC_GARM_113');
    bc.guard(app);
    const how = !listed ? 'not listed' : !rows.length ? 'no rows' : !printOpened ? 'print refused' : 'PRINTABLE';
    await app.note(`QA_Shirt (agency Print Label = No): ${how}`);
    expect(how, 'QA_Shirt variants cannot be printed: not listed, or print refused with a message').not.toBe('PRINTABLE');
    if (listed && rows.length) expect(said, 'the refusal comes with a message').toMatch(/\S/);
    await bc.closeWindows(app);
    await bc.home(app);
  });
});
