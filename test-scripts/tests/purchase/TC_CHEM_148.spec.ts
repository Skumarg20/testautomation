// TC_CHEM_148: Purchase without expiry on a batch item is refused when Expiry Date Required = Yes   (P1; CR 116)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run; QA Chemist only).
// Companies: QA Chemist, repeated in QA Pharma Distribution (sheet precondition 1): one test per company.
// Setting: 'Expiry Date Required' = Yes. Live 11-Dec-2026 (purchase/TC_CHEM_145) the Control Room has no row with that
// label; as there it is left to the company baseline when the row is not found (optionalEnv), and the Exp. Date cell of
// the line proves it is on.
// Test data the script makes itself: a NEW supplier (QA_Supp_CHEM_148_<time>, in place of QA_Supplier_Reg), a fresh
// Invoice No. and a NEW batch name (X148<time>, in place of QA_B_NOEXP). QA_BATCH_ITEM is created when missing.
// Grid order (live TC_CHEM_145): Batch -> Exp. Date -> Qty -> Free -> Rate -> Batch Details (MRP). Pur. Rate 80 and MRP 120
// (step 3) come after the expiry, so they are typed only if the empty expiry is let through.
// Note on step 1: "Create (Alt+N)" - Alt+N is the Sale Bill shortcut; Purchase > Bill > Create is used.
// Destructive: no (nothing may be saved; a bill that saves anyway is deleted in clean-up).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_BATCH_ITEM';
const focusedId = (app: App) => app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.id || '').catch(() => '');

for (const company of ['QA Chemist', 'QA Pharma Distribution']) test(`Purchase without expiry on a batch item is refused when Expiry Date Required = Yes (${company})`,
  { tag: ['@TC_CHEM_148', '@p1', '@purchase', '@expiry'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_148', createsData: false });
  const supplier = os.freshName('QA_Supp_CHEM_148');
  const inv = os.freshName('P148').replace('_', '-');
  const batch = os.freshName('X148').replace('_', '');

  try {
    await app.useCompany(company);
    await app.ensureSetting('Expiry Date Required = Yes', { optionalEnv: true });
    await td.ensureItem(app, ITEM);

    await test.step('1. Open Purchase > Bill > Create (Alt+N), pick QA_Supplier_Reg', async () => {
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, supplier);
      await pur.billHeader(app, inv);
    });

    await test.step('2. Add QA_BATCH_ITEM; the batch window opens', async () => {
      await pur.pickItem(app, ITEM);
      await app.assertVisible('#txt-batchLinkID-0', { note: 'Batch cell' });
    });

    await test.step('3. Batch = QA_B_NOEXP, Pur. Rate 80, MRP 120', async () => {
      await pur.newBatch(app, batch);
      await app.assertVisible('#txt-expiryDate-0', { note: 'Expiry Date Required = Yes: the Exp. Date cell is asked' });
    });

    await test.step('4. Leave Exp Date empty', async () => {
      await app.press('Control+a', { target: '#txt-expiryDate-0', optional: true });
      await app.press('Delete', { target: '#txt-expiryDate-0', optional: true, note: 'Exp Date empty' });
    });

    await test.step('5. Press Enter to close the batch window', async () => {
      await app.press('Enter', { note: 'Enter on the empty Exp Date' });
      await app.sleep(2);
      await app.screenshot('TC_CHEM_148_no_expiry');
    });

    await test.step('6. Read any message; then press F10 to save', async () => {
      const said = (await app.page.locator('ngb-modal-window:visible, .notifier__notification').allInnerTexts().catch(() => [] as string[])).join(' | ').replace(/\s+/g, ' ');
      const focus = await focusedId(app);
      await app.note(`After Enter on the empty expiry: message ${JSON.stringify(said)}, focus on #${focus}`);
      expect(/expiry/i.test(focus) || /exp/i.test(said), 'the batch row is not accepted without an expiry (message or focus back on Exp Date)').toBe(true);
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { optional: true, insideModal: true, note: 'Close the message (when shown)' });
      // the rest of the line only if the empty expiry was let through
      if (!/expiry/i.test(await focusedId(app))) {
        await pur.cell(app, 'quantity', 1);
        await pur.cell(app, 'salePurchaseRate', 80);
        await app.fill('#txtmrp', 120, { optional: true, ifText: 'Batch Details', insideModal: true, note: 'MRP 120' });
      }
      await app.press('F10', { note: 'F10 to save' });
      await app.sleep(2.5);
      await app.press('F10', { optional: true, unlessText: 'Select Party', note: 'F10 again (Bill Discount -> Bill Value)' });
      await app.sleep(2.5);
      await app.assertNoText('Purchase Bill saved successfully', { note: 'the bill is not saved' });
    });

    await test.step('7. Esc and close without saving', async () => {
      await pur.leaveBill(app);
      await pur.purchaseBillList(app);
      await app.fill('#SearchBox >> visible=true', inv, { note: `Search ${inv}` });
      await app.sleep(2.5);
      await app.assertNotVisible(pur.billRow(inv), { note: `Bill ${inv} with an empty expiry is not saved` });
    });
  } finally {
    await app.cleanup(async () => {
      await pur.deleteBill(app, inv);
      await os.home(app);
    });
  }
});
