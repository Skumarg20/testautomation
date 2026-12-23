// TC_CPUR_084: Export ticked purchase bills to Excel from the list   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (the case had no script).
// Selectors: purchase bills from lib/outstandingMoreSteps.purchaseBill (live 14-Dec-2026); list and search box from
// lib/purchaseSteps.ts; row check box as the old AI script TC_CPUR_086 (ag-selection-checkbox); the Export button
// (careportal:308662#0) - TODO live: its exact title. The file is read by orpt.fileText (openpyxl through Python).
// Test data the script makes itself: a NEW supplier (QA_Sup_CPUR_084_<time>) and two purchase bills of 100.00
// (QA084A_<time>, QA084B_<time>).
// Data notes: company QA GST Billing General (os.COMPANY).
// Destructive: creates a supplier and two purchase bills; both bills are deleted at the end.
import * as path from 'node:path';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as orpt from '../../lib/outstandingReportSteps';
import * as pur from '../../lib/purchaseSteps';

/** Tick the check box of the list row of `inv`. */
async function tick(app: App, inv: string): Promise<void> {
  await app.click(`xpath=(${pur.listRow(inv, 'partyBillNo')}//*[self::input[@type="checkbox"] or contains(@class,"ag-selection-checkbox") or contains(@class,"ag-checkbox-input")])[1]`, { note: `Tick ${inv}` });
  await app.sleep(1);
}

test('Export ticked purchase bills to Excel from the list → two new bills → Purchase > Bill → tick both → Export (Excel) → the Excel file downloads and holds the two bills',
  { tag: ['@TC_CPUR_084', '@p3', '@purchase', '@export'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_084', createsData: true });
  const supplier = os.freshName('QA_Sup_CPUR_084');
  const t = supplier.slice(-8);
  const invA = `QA084A_${t}`;
  const invB = `QA084B_${t}`;
  let file = '';

  // Precondition: at least two purchase bills
  await app.useCompany(os.COMPANY);
  await omore.purchaseBill(app, supplier, invA, 100);
  await omore.purchaseBill(app, supplier, invB, 100);

  await test.step('1. Open Purchase > Bill', async () => {
    await pur.purchaseBillList(app);
    await app.fill('#SearchBox >> visible=true', t, { note: `Show the run's two bills (${t})` });
    await app.sleep(2.5);
    await app.assertVisible(pur.billRow(invA));
    await app.assertVisible(pur.billRow(invB));
  });

  await test.step('2. Tick the check boxes of two bills', async () => {
    await tick(app, invA);
    await tick(app, invB);
  });

  await test.step('3. Click Export (choose Excel if asked)', async () => {
    // the file may come at the Export click or after an Excel choice: both are caught
    let dl = app.page.waitForEvent('download', { timeout: 20000 }).catch(() => null);
    await app.click('xpath=(//*[(self::button or self::a) and (contains(normalize-space(),"Export") or @title="Export" or @title="Excel") and not(ancestor::ngb-modal-window)])[1]', { note: 'Export' });
    let got = await dl;
    if (!got && await os.seen(app, 'Excel')) {
      dl = app.page.waitForEvent('download', { timeout: 60000 }).catch(() => null);
      await app.click('xpath=(//*[(self::button or self::a or self::li or self::span) and (normalize-space()="Excel" or @title="Excel" or contains(normalize-space(),"Export To Excel"))])[last()]', { note: 'Excel' });
      got = await dl;
    }
    if (got) {
      file = path.join(app.outDir, 'downloads', `TC_CPUR_084_${got.suggestedFilename()}`);
      await got.saveAs(file);
    }
    await app.note(`Downloaded: ${file || '(nothing)'}`);
    expect(file, 'an Excel file downloads').toMatch(/\.xlsx?$/i);
  });

  await test.step('4. Open the downloaded file', async () => {
    const text = orpt.fileText(file);
    await app.note(`File text: ${text.slice(0, 800)}`);
    expect(text, `the file contains ticked bill ${invA}`).toContain(invA);
    expect(text, `the file contains ticked bill ${invB}`).toContain(invB);
  });

  // clean-up: delete both test bills
  await pur.deleteBill(app, invA);
  await pur.deleteBill(app, invB);
  await os.home(app);
});
