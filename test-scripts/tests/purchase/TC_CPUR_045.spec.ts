// TC_CPUR_045: Maximum Level crossed indication when a purchase takes stock over the item's maximum   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (no script existed for this case).
// Company: the sheet names QA Billing General ("any QA trade company works the same way"); QA GST Billing General
// (os.COMPANY) is used as for every purchase case of this chunk.
// Test data the script makes itself (the sheet's precondition "QA_Item_GST12: Maximum qty 50; current stock 45" on a
// NEW item, so the shared QA_Item_GST12 is not changed): item QA_Item_P045_<time> made in Master > Item > F2 with
// Max. Quantity 50 (Advance Info > Quantity) and Purchase Rate 50, then a purchase bill of 45 (P045S-<time>) gives
// stock 45; supplier QA_Supplier_Reg created when missing. The test bill (P045-<time>) is never saved.
// Setting: 'Indicate if Stock going Minimum/Maximum Level' (CR 231) is changed in the bill's settings panel (gear,
// app.formSetting); it is a screen setting, so the spec reads it first and puts it back in the finally block.
// Screen facts NOT recorded live (TODO live): the Max. Quantity box (backend/knowledge/inventory.yaml: MinimumQuantity /
// MaximumQuantity under Advance Info > Quantity) and the exact indication text (sheet: 'Maximum Level crossed').
// Destructive: creates one item; the stock bill is deleted in clean-up; the setting is put back.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const SUPPLIER = 'QA_Supplier_Reg';
const LABEL = 'Indicate if Stock going Minimum/Maximum Level';
const MAX_CROSSED = /Maximum\s*Level\s*crossed/i;

/** Master > Item > F2: a new item with Purchase Rate 50, Sale Rate A 100, M.R.P. 150 and Max. Quantity 50. */
async function createItem(app: App, item: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  if ((await app.page.locator('#txtItemCode').isVisible().catch(() => false)) && !(await app.page.locator('#txtItemCode').inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', item.slice(0, 20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', item, { note: `Product ${item}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take a tax category' });
  await app.sleep(1.5);
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.fill('#txtmrp', 150, { note: 'M.R.P. 150' });
  await app.fill('#txtprate', 50, { note: 'Purchase Rate 50' });
  await app.fill('#txtratea', 100, { note: 'Sale Rate A 100' });
  // TODO live: Advance Info > Quantity > Max. Quantity
  await app.clickText('Advance Info', { note: 'Advance Info' });
  await app.sleep(1.5);
  await app.clickText('Quantity', { optional: true, note: 'Quantity' });
  await app.sleep(1);
  await app.fill('#MaximumQuantity, [formcontrolname="MaximumQuantity"], [id*="MaximumQuantity" i] >> visible=true', 50, { note: 'Maximum qty 50' });
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
}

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

/** Line `row`: the item, Qty (Enter); returns the windows / toasts seen right after the quantity. */
async function qtyLine(app: App, row: number, item: string, qty: number, toasts: () => Promise<string>): Promise<string> {
  await pur.pickItemAt(app, row, item);
  await app.press('Enter', { target: `#txt-batchLinkID-${row}`, optional: true, note: 'Batch: keep / new (only in a batch-wise company)' });
  await pur.cellAt(app, row, 'quantity', qty);
  await app.sleep(1.5);
  const said = `${await om.windowsText(app)} ${await toasts()} ${await app.page.locator('body').innerText().catch(() => '')}`;
  await app.note(`After Qty ${qty} on line ${row + 1}: ${(await om.windowsText(app)).replace(/\s+/g, ' ').slice(0, 160)}`);
  return said;
}

test("Maximum Level crossed indication when a purchase takes stock over the item's maximum",
  { tag: ['@TC_CPUR_045', '@p2', '@purchase', '@stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_045', createsData: true });
  const item = os.freshName('QA_Item_P045');
  const stockInv = os.freshName('P045S').replace('_', '-');
  const inv = os.freshName('P045').replace('_', '-');
  let stockSaved = false;
  let original = '';
  let toasts: () => Promise<string> = async () => '';

  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);
      // Precondition: the item's Maximum qty 50 and current stock 45 (new item + a purchase of 45)
      await createItem(app, item);
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await pur.billHeader(app, stockInv);
      await pur.itemLine(app, 0, item, 45, 0, 50);
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully');
      stockSaved = true;
      await pur.leaveBill(app);
      expect(await td.itemStock(app, item), 'precondition: current stock 45').toBe(45);
    });

    await test.step("2. Open Purchase > Bill and click Create (F2), or press Alt+P: a new Purchase Bill opens with the 'Select Party' window", async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step("3. In Select Party pick QA_Supplier_Reg and press Enter (if 'How would you like to create your purchase bill?' appears, click 'Start Manual Entry'; close any pending order / challan window with Esc)", async () => {
      await td.pickOrCreateSupplier(app, SUPPLIER);
    });

    await test.step('4. Invoice No.: type QA-CPUR-045 and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
      toasts = os.watchToasts(app);
    });

    await test.step("5. Click the Settings (cog) icon in the purchase bill window: the 'Purchase Bill Setting' window opens; set 'Indicate if Stock going Minimum/Maximum Level' = Yes and press Esc", async () => {
      original = await readScreenSetting(app);
      await app.formSetting(`${LABEL} = Yes`);
      await app.press('Escape', { optional: true, ifText: 'Purchase Bill Setting', note: 'Esc' });
      await app.sleep(1.5);
    });

    let first = '';
    await test.step('6. Line 1: QA_Item_GST12, Qty 10 (Enter)', async () => {
      first = await qtyLine(app, 0, item, 10, toasts);
    });

    await test.step('7. Look for the indication', async () => {
      await app.screenshot('TC_CPUR_045_yes');
      expect(first, "Yes: indication 'Maximum Level crossed' (45 + 10 = 55 > 50)").toMatch(MAX_CROSSED);
      await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnYes" or @id="btnOk" or normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Yes"]',
        { optional: true, insideModal: true, note: 'Close the indication' });
      await app.sleep(1);
      for (const c of ['free', 'salePurchaseRate'] as const) await app.press('Enter', { target: `#txt-${c}-0`, optional: true });
      await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
      await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'Disc: Enter (next line)' });
      await app.sleep(1.5);
    });

    await test.step('8. Set the setting to No and add the item again on line 2', async () => {
      await app.formSetting(`${LABEL} = No`);
      await app.press('Escape', { optional: true, ifText: 'Purchase Bill Setting', note: 'Esc' });
      await app.sleep(1.5);
      const t2 = os.watchToasts(app);
      const count = async () => ((await app.page.locator('body').innerText().catch(() => '')).match(new RegExp(MAX_CROSSED.source, 'gi')) || []).length;
      const before = await count();
      await qtyLine(app, 1, item, 10, t2);
      await app.screenshot('TC_CPUR_045_no');
      expect(`${await om.windowsText(app)} ${await t2()}`, 'No: no indication (no window, no message)').not.toMatch(MAX_CROSSED);
      expect(await count(), 'No: no new indication on the screen for line 2').toBe(before);
    });

    await test.step('9. Press Esc (Close) and answer Yes to close the bill without saving', async () => {
      await pur.leaveBill(app);
      expect(await td.itemStock(app, item), 'Nothing is saved: the stock stays 45').toBe(45);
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
      if (stockSaved) await pur.deleteBill(app, stockInv);
    });
  }
});
