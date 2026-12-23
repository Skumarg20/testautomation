// TC_CPUR_056: 'Cursor wait on Additional Ledgers in Billing' = Wait on Tab - cursor goes to additional ledgers only on Tab   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run).
// Company: the sheet names QA Billing General ("any QA trade company works the same way"); QA GST Billing General
// (os.COMPANY) is used as for every purchase case of this chunk.
// Test data the script makes itself: fresh Invoice Nos. per run (P056-<time>, P056W-<time>); supplier QA_Supplier_Reg /
// item QA_Item_GST12 created when missing (testData).
// Setting: 'Cursor wait on Additional Ledgers in Billing' (2369; select #txtcursorwaitonadditionaledger, options Wait on
// Tab / Yes / No - backend/knowledge/purchase.yaml) is changed in the bill's settings panel (gear, app.formSetting); it is
// a screen setting, so the spec reads it first and puts it back in the finally block.
// Where the cursor is: the focused element's id; the Additional Details grid cells are #txt-ledgerLinkID-<n> /
// #txt-percentage-<n> / #txt-amount-<n> (purchaseSteps.additionalLedger, TC_CPUR_054 passed).
// QUESTION: expected 1 says "Wait on Tab: ... F10 saves straight away" but the sheet presses F10 only after switching to
// Yes; it is checked in an added step 9b on a second bill with Wait on Tab.
// Destructive: saves two purchase bills (the case allows it) and deletes them in clean-up; the setting is put back.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';
const LABEL = 'Cursor wait on Additional Ledgers in Billing';
const IN_ADDITIONAL = /^txt-(ledgerLinkID|percentage|amount)-\d+$/;

/** The value the gear panel shows for LABEL now (the panel is opened and closed again). */
async function readScreenSetting(app: App): Promise<string> {
  await app.click('#aControlRoomSetting', { note: 'Settings (cog) icon' });
  const sel = app.page.locator(`xpath=//*[normalize-space(text())="${LABEL}"]/ancestor::*[.//select][1]//select`).first();
  if (!(await sel.isVisible().catch(() => false))) await app.clickText('Advance Setting', { optional: true });
  await sel.waitFor({ state: 'visible', timeout: 8000 });
  const v = await sel.evaluate((e) => { const x = e as HTMLSelectElement; return x.options[x.selectedIndex] ? x.options[x.selectedIndex].text.trim() : ''; });
  await app.page.evaluate(`() => { const b = [...document.querySelectorAll('button.itemcontrolClose')].find(e => {
    const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= window.innerWidth; }); if (b) b.click(); }`);
  await app.sleep(1);
  await app.note(`${LABEL} is ${v}`);
  return v;
}

async function setScreen(app: App, value: string): Promise<void> {
  await app.formSetting(`${LABEL} = ${value}`);
  await app.press('Escape', { optional: true, ifText: 'Purchase Bill Setting', note: 'Esc' });
  await app.sleep(1.5);
}

/** id of the focused element (logged). */
async function focused(app: App, when: string): Promise<string> {
  const id = await app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.id || '').catch(() => '');
  await app.note(`Cursor ${when}: ${id ? '#' + id : '(no id)'}`);
  return id;
}

async function newBill(app: App, inv: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await pur.billHeader(app, inv);
}

test("'Cursor wait on Additional Ledgers in Billing' = Wait on Tab - cursor goes to additional ledgers only on Tab",
  { tag: ['@TC_CPUR_056', '@p2', '@purchase', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_056', createsData: true });
  const inv = os.freshName('P056').replace('_', '-');
  const inv2 = os.freshName('P056W').replace('_', '-');
  const saved: string[] = [];
  let original = '';
  let toasts: () => Promise<string> = async () => '';

  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);
      await td.ensureItem(app, ITEM);
    });

    await test.step("2. Open Purchase > Bill and click Create (F2), or press Alt+P: a new Purchase Bill opens with the 'Select Party' window", async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step("3. In Select Party pick QA_Supplier_Reg and press Enter (if 'How would you like to create your purchase bill?' appears, click 'Start Manual Entry'; close any pending order / challan window with Esc)", async () => {
      await td.pickOrCreateSupplier(app, SUPPLIER);
    });

    await test.step('4. Invoice No.: type QA-CPUR-056 and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
      toasts = os.watchToasts(app);
    });

    await test.step("5. Click the Settings (cog) icon in the purchase bill window: the 'Purchase Bill Setting' window opens; set 'Cursor wait on Additional Ledgers in Billing' = Wait on Tab, Esc", async () => {
      original = await readScreenSetting(app);
      await setScreen(app, 'Wait on Tab');
    });

    await test.step("6. Line 1: Product = QA_Item_GST12 (Enter), Qty 10 (Enter), Free 0 (Enter), Rate 100 (Enter); if the 'Batch Details' window opens for a new batch, type M.R.P. 150 and press Enter", async () => {
      await pur.itemLine(app, 0, ITEM, 10, 0, 100, 150);
    });

    await test.step('7. Press Tab and see where the cursor goes; press Esc back to the grid', async () => {
      await app.press('Tab', { note: 'Tab' });
      await app.sleep(1.5);
      await app.screenshot('TC_CPUR_056_tab');
      expect(await focused(app, 'after Tab'), 'Wait on Tab: Tab moves the cursor to Additional Details').toMatch(IN_ADDITIONAL);
      await app.press('Escape', { note: 'Esc back to the grid' });
      await app.sleep(1.5);
      await app.click('#btnNo', { optional: true, insideModal: true, note: 'Stay on the bill (when Esc asks to close it)' });
    });

    await test.step('8. Change the setting to Yes (Esc) and press F10', async () => {
      await setScreen(app, 'Yes');
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Back on line 1' });
      await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list (when it opened)' });
    });

    await test.step('9. See where the cursor goes before the bill saves', async () => {
      let stop = '';
      for (let i = 0; i < 3 && !stop; i++) {
        await app.press('F10', { note: i ? 'F10 again' : 'F10' });
        await app.sleep(2.5);
        const id = await focused(app, `after F10 #${i + 1}`);
        if (IN_ADDITIONAL.test(id) || (await app.page.locator('ngb-modal-window').count()) || /saved successfully/i.test(await toasts())) stop = id || 'window';
      }
      await app.screenshot('TC_CPUR_056_yes');
      expect(await toasts(), 'Yes: the bill is not saved before the cursor stops').not.toMatch(/saved successfully/i);
      expect(stop, 'Yes: on save the cursor stops on Additional Details first').toMatch(IN_ADDITIONAL);
      // the case saves the bill: go on with the save from Additional Details
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully');
      saved.push(inv);
      await pur.leaveBill(app);
    });

    await test.step('9b. (Expected 1, see the QUESTION) Wait on Tab: F10 saves straight away', async () => {
      await newBill(app, inv2);
      const t2 = os.watchToasts(app);
      await setScreen(app, 'Wait on Tab');
      await pur.itemLine(app, 0, ITEM, 10, 0, 100, 150);
      await app.press('F10', { note: 'F10' });
      await app.sleep(2.5);
      expect(await focused(app, 'after F10 (Wait on Tab)'), 'Wait on Tab: F10 does not stop on Additional Details').not.toMatch(IN_ADDITIONAL);
      await pur.savePurchaseBill(app);
      expect(await t2(), 'Wait on Tab: the bill saves').toMatch(/saved successfully/i);
      saved.push(inv2);
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (original) {
        await pur.newPurchaseBill(app);
        await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the supplier list' });
        await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
        await app.formSetting(`${LABEL} = ${original}`, { note: `put the screen setting back to ${original}` });
        await pur.leaveBill(app);
      }
      // both numbers are tried: a save may slip through before its message is read (the delete steps are optional)
      for (const i of [inv, inv2]) await pur.deleteBill(app, i);
      void saved;
    });
  }
});
