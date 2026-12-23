// TC_GRBI_022: F11 on Invoice No. opens the Import Bill popup   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) did not check the window's fields nor where the cursor goes after Esc.
// Flow as seen live: TC_GRBI_030 (passed 18-Nov-2026, QA GST Grocery): Alt+P -> Select Party -> QA_Supplier_Reg -> Start Manual
// Entry -> cursor on Invoice No. (input[id^="txtentryNo"], placeholder 'F11 - Import' per knowledge/purchase.yaml).
// 'Import Bill' fields from the sheet (careportal:296951): Import from, Method Name, File Path, Show un-matched.
// Test data: supplier QA_Supplier_Reg (created when missing). "Nothing is saved": the Purchase Bill List row count of the
// supplier is the same before and after.
// Not destructive: nothing is imported and the bill is closed without saving.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const CO = 'QA GST Grocery';
const SUPPLIER = 'QA_Supplier_Reg';
const INV = 'input[id^="txtentryNo"]';
const IMPORT_WIN = 'ngb-modal-window:visible:has-text("Import Bill")';

/** Purchase Bill List rows of the supplier (distinct grid rows). */
async function supplierBills(app: App): Promise<number> {
  await pur.purchaseBillList(app);
  await app.fill('#SearchBox >> visible=true', SUPPLIER, { note: `Search ${SUPPLIER}` });
  await app.sleep(2.5);
  const n = await app.page.evaluate((s) => {
    const seen = new Set<string>();
    document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (((r as HTMLElement).innerText || '').toUpperCase().includes(s.toUpperCase())) seen.add(r.getAttribute('row-index') || '');
    });
    return seen.size;
  }, SUPPLIER).catch(() => -1);
  await app.note(`Purchase Bill List: ${n} row(s) of ${SUPPLIER}`);
  await os.home(app);
  return n;
}

test('F11 on Invoice No. opens the Import Bill popup',
  { tag: ['@TC_GRBI_022', '@p3', '@purchase', '@grocery', '@import'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_022', createsData: false });
  await app.useCompany(CO);
  const before = await supplierBills(app);

  try {
    await test.step("1-2. Press Alt+P (or Purchase > Bill > Create): the 'Select Party' window opens; pick QA_Supplier_Reg and press Enter; if 'How would you like to create your purchase bill?' appears click 'Start Manual Entry'", async () => {
      await os.home(app);
      await app.press('Alt+p', { note: 'New Purchase Bill (Alt+P)' });
      await app.waitText('Select Party');
      await app.sleep(1.5);
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party ${SUPPLIER}` });
    });

    await test.step("3. Click in Invoice No. (placeholder 'F11 - Import')", async () => {
      await app.click(INV, { note: 'Invoice No.' });
      const ph = await app.page.locator(INV).first().getAttribute('placeholder').catch(() => '');
      if (!app.failed) expect(ph ?? '', "Invoice No. placeholder is 'F11 - Import'").toMatch(/F11\s*-\s*Import/i);
    });

    await test.step('4. Press F11', async () => {
      await app.press('F11', { target: INV, note: 'F11 on Invoice No.' });
      await app.sleep(2);
    });

    await test.step('5. Read the window title and its fields', async () => {
      await app.assertVisible(IMPORT_WIN, { note: "the 'Import Bill' window is open" });
      await app.screenshot('TC_GRBI_022_import_bill');
      const text = ((await app.page.locator(IMPORT_WIN).last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
      await app.note(`Import Bill window: ${text.slice(0, 400)}`);
      if (app.failed) return;
      expect(text, "F11 opens the 'Import Bill' window").toMatch(/Import Bill/i);
      for (const f of [/Import from/i, /Method Name/i, /File Path/i, /Show un-?\s*matched/i]) expect.soft(text, `field ${f.source} in Import Bill`).toMatch(f);
      expect(test.info().errors, 'Import Bill fields: Import from, Method Name, File Path, Show un-matched').toHaveLength(0);
    });

    await test.step('6. Press Esc', async () => {
      await app.press('Escape', { note: 'Esc closes Import Bill' });
      await app.sleep(1.5);
      await app.assertNotVisible(IMPORT_WIN, { note: 'Import Bill is closed' });
      await app.assertVisible(`${INV}:focus`, { note: 'the cursor is back on Invoice No.' });
    });

    await test.step('7. Close the bill with Esc + Yes', async () => {
      for (let i = 0; i < 2; i++) {
        await app.press('Escape', { optional: true, note: 'Esc' });
        await app.sleep(1);
        await app.click('#btnYes', { optional: true, insideModal: true, note: 'leave without saving: Yes' });
        await app.sleep(1.5);
      }
      await os.home(app);
      const after = await supplierBills(app);
      if (!app.failed) expect(after, 'nothing is saved: the supplier has as many purchase bills as before').toBe(before);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
