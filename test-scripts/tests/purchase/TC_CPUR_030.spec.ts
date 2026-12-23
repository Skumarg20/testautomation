// TC_CPUR_030: 'Free Quantity Required in Purchase' = Yes shows the Free column; No hides it   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: the bill's Settings (cog) through app.formSetting (lib/app.ts; accounting/TC_CACC_125); grid header cells
// .ag-header-cell[col-id] (col-id 'free', 'quantity', 'salePurchaseRate' - backend/knowledge/purchase.yaml and the old
// script); purchase bill / item from lib/purchaseSteps.ts (TC_CPUR_061, live 15-Dec-2026).
// The cog setting is the company's Control Room row 'Free Quantity Required in Purchase' (CR 189): changed from the cog
// as the sheet says, so the value read first is put back in the clean-up (sheet step 10 sets Yes).
// Step 9 types Qty on line 1, so line 1 gets the item QA_Item_GST12 first (a Qty cell needs an item).
// Company: QA GST Billing General (os.COMPANY: the purchase company of the live specs; the sheet allows any QA trade).
// Test data the script makes itself: a NEW registered supplier (QA_Supp_CPUR_030_<time>, test GSTIN).
// Not destructive: the bill is closed with Esc + Yes, nothing is saved; a company setting is changed and put back.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const LABEL = 'Free Quantity Required in Purchase';

/** A NEW registered supplier: created from Select Party of a purchase bill left unsaved, then given a test GSTIN. */
async function newRegisteredSupplier(app: App, name: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, name);
  await pur.leaveBill(app);
  await td.ensureSupplierGstin(app, name, '', `AAACQ${String(Date.now()).slice(-4)}R`);
}

/** Value of a setting in the bill's Settings (cog) window; the window is closed again. */
async function screenSetting(app: App, label: string): Promise<string> {
  if (app.failed) return '';
  await app.click('#aControlRoomSetting', { note: 'Settings (cog) icon' });
  const sel = app.page.locator(`xpath=//*[normalize-space(text())="${label}"]/ancestor::*[.//select][1]//select`).first();
  if (!(await sel.isVisible().catch(() => false))) await app.clickText('Advance Setting', { optional: true });
  await sel.waitFor({ state: 'visible', timeout: 8000 });
  const v = await sel.evaluate((e) => { const x = e as HTMLSelectElement; return x.options[x.selectedIndex] ? x.options[x.selectedIndex].text.trim() : ''; });
  await app.page.evaluate(`() => { const b = [...document.querySelectorAll('button.itemcontrolClose')].find(e => {
    const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= window.innerWidth; }); if (b) b.click(); }`);
  await app.sleep(1);
  await app.note(`${label} is ${v}`);
  return v;
}

/** The item grid's column ids, left to right (header cells shown). */
async function columns(app: App): Promise<string[]> {
  const cols = await app.page.evaluate(() => ([...document.querySelectorAll('.ag-header-cell[col-id]')] as HTMLElement[])
    .filter((h) => h.getClientRects().length && !h.closest('ngb-modal-window'))
    .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)
    .map((h) => h.getAttribute('col-id') || ''));
  await app.note(`Grid columns: ${cols.join(', ')}`);
  return cols;
}

test("'Free Quantity Required in Purchase' = Yes shows the Free column; No hides it → purchase bill Settings (cog): Yes → a 'Free' column right after Qty → No → no Free column, Qty 10 + Enter goes to Rate → back to Yes → nothing saved",
  { tag: ['@TC_CPUR_030', '@p2', '@purchase', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_030', createsData: false });
  const supplier = os.freshName('QA_Supp_CPUR_030');
  const inv = os.freshName('QA030');
  let original = '';
  let toasts: () => Promise<string> = async () => '';

  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);   // see the company note at the top
      await td.ensureItem(app, ITEM);
      await newRegisteredSupplier(app, supplier);
      toasts = os.watchToasts(app);
    });

    await test.step("2. Open Purchase > Bill and click Create (F2), or press Alt+P: a new Purchase Bill opens with the 'Select Party' window", async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step("3. In Select Party pick QA_Supplier_Reg and press Enter (if 'How would you like to create your purchase bill?' appears, click 'Start Manual Entry'; close any pending order / challan window with Esc)", async () => {
      await pur.pickParty(app, supplier);
      await pur.closePendingWindow(app);
    });

    await test.step('4. Invoice No.: type QA-CPUR-030 and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
    });

    await test.step("5. Click the Settings (cog) icon in the purchase bill window: the 'Purchase Bill Setting' window opens", async () => {
      original = await screenSetting(app, LABEL);
    });

    await test.step(`6. Set '${LABEL}' = Yes and press Esc`, async () => {
      await app.formSetting(`${LABEL} = Yes`);
      await app.press('Escape', { optional: true, ifText: LABEL });
      await app.sleep(1.5);
    });

    await test.step('7. Read the grid column headers after Qty', async () => {
      const cols = await columns(app);
      const q = cols.indexOf('quantity');
      expect(q, 'the grid has a Qty column').toBeGreaterThanOrEqual(0);
      expect(cols[q + 1], "Yes: a 'Free' column is shown right after Qty").toBe('free');
    });

    await test.step('8. Open the Settings icon again, set it = No and press Esc', async () => {
      await app.formSetting(`${LABEL} = No`);
      await app.press('Escape', { optional: true, ifText: LABEL });
      await app.sleep(1.5);
    });

    await test.step('9. Read the grid column headers again; type Qty 10 on line 1 and see where Enter moves the cursor', async () => {
      const cols = await columns(app);
      expect(cols, 'No: no Free column').not.toContain('free');
      await pur.pickItemAt(app, 0, ITEM);
      await pur.cellAt(app, 0, 'quantity', 10);
      const at = await app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.id || '');
      await app.note(`After Qty 10 + Enter the cursor is on #${at}`);
      expect(at, 'No: the cursor goes from Qty to Rate').toBe('txt-salePurchaseRate-0');
    });

    await test.step('10. Set it back to Yes', async () => {
      await app.formSetting(`${LABEL} = Yes`);
      await app.press('Escape', { optional: true, ifText: LABEL });
      await app.sleep(1.5);
    });
  } finally {
    await test.step('11. Press Esc (Close) and answer Yes to close the bill without saving', async () => {
      await app.cleanup(async () => {
        // a passed run ends on Yes (step 10): another starting value, or a failed run, is put back here
        if (original && (app.failed || original !== 'Yes')) {
          await app.formSetting(`${LABEL} = ${original}`, { note: `put the setting back to ${original}` });
        }
        await pur.leaveBill(app);
      });
      if (!app.failed) expect(await toasts(), 'nothing is saved').not.toMatch(/saved successfully/i);
    });
  }
});
