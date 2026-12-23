// TC_CPUR_107: Purchase order calculation type Exclusive gives 112 for rate 100 at 12%   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: Purchase > Order list / Create from purchase/TC_PUR_001 (passed 19-Nov-2026); the window's Settings icon
// (#aControlRoomSetting) through app.formSetting; footer 'Invoice Value' and CGST / SGST rows from lib/purchaseSteps.ts
// (invoiceValue, taxValue, TC_CPUR_061).
// Test data the script makes itself: a NEW registered supplier (QA_Sup_CPUR_107_<time>, GSTIN from td.ensureSupplierGstin
// with a fresh PAN, so the 12% GST is charged). Nothing is saved.
// Data notes: company QA GST Billing General (os.COMPANY); 'Purchase Order' = Yes (fixture puts it back). The order
// window's 'Calculation Type' is read first and set back in the clean-up.
// Expected values derived from the line: 100 + 12% = 112.00; inclusive 100 / 1.12 = 89.29 taxable, 10.71 tax.
// QUESTION: with CGST + SGST each of 5.355 the footer may show 5.36 + 5.36 = 10.72; the sheet's 10.71 is asserted.
// Destructive: creates a supplier; the order is discarded.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const CALC = 'Calculation Type';
const freshPan = () => `AAACQ${String(Date.now()).slice(-4)}R`;

async function newRegisteredSupplier(app: App, name: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await omore.createSupplier(app, name);
  await pur.leaveBill(app);
  await td.ensureSupplierGstin(app, name, 'QA_Supplier', freshPan());
}

async function orderList(app: App): Promise<void> {
  await pur.purchaseMenu(app, 'Order');
  await app.waitText('Purchase Order List');
  await app.sleep(2);
}

async function closePanel(app: App): Promise<void> {
  await app.page.evaluate(() => {
    const b = ([...document.querySelectorAll('button.itemcontrolClose')] as HTMLElement[]).find((e) => {
      const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= window.innerWidth;
    });
    if (b) b.click();
  });
  await app.sleep(1);
}

async function formSettingNow(app: App, label: string): Promise<string> {
  await app.click('#aControlRoomSetting', { note: 'Settings icon' });
  await app.sleep(2);
  const sel = app.page.locator(`xpath=//*[normalize-space(text())="${label}"]/ancestor::*[.//select][1]//select`).first();
  if (!(await sel.isVisible().catch(() => false))) {
    await app.clickText('Advance Setting', { note: 'Advance Setting' });
    await app.sleep(1.5);
  }
  const v = await sel.evaluate((e) => { const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim(); });
  await closePanel(app);
  await app.note(`Screen setting ${label} is '${v}'`);
  return v;
}

/** CGST + SGST (or IGST) shown in the footer. */
async function taxShown(app: App): Promise<number> {
  let sum = 0;
  for (const tax of ['CGST', 'SGST', 'IGST']) {
    const t = await app.page.locator(`xpath=(//div[normalize-space()="${tax}"]/following-sibling::div[1])[1]`).innerText().catch(() => '');
    sum += os.num(t);
  }
  return Math.round(sum * 100) / 100;
}

test('Purchase order calculation type Exclusive gives 112 for rate 100 at 12% → Purchase > Order (+) → Settings: Exclusive → registered supplier, QA_Item_GST12 1 x 100 → amount 112.00 → Settings: Inclusive → amount 100.00 (taxable 89.29 + tax 10.71) → discard',
  { tag: ['@TC_CPUR_107', '@p3', '@purchase', '@order'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_107', createsData: true });
  const supplier = os.freshName('QA_Sup_CPUR_107');
  let orig = '';

  await app.useCompany(os.COMPANY);
  await app.setSetting('Purchase Order = Yes');
  await td.ensureItem(app, ITEM);
  await newRegisteredSupplier(app, supplier);

  try {
    await test.step('1. Open Purchase > Order (+)', async () => {
      await orderList(app);
      await app.press('F2', { note: 'Create (+)' });
      await app.waitText('Select Party');
      await app.sleep(1.5);
      await app.press('Escape', { note: 'Close the party list to reach the Settings icon' });
      await app.sleep(1.5);
    });

    await test.step("2. Click the Settings icon; in 'Calculation Type' select Exclusive; press Esc", async () => {
      orig = await formSettingNow(app, CALC);
      await app.formSetting(`${CALC} = Exclusive`, { note: 'Calculation Type = Exclusive (set back in the clean-up)' });
    });

    await test.step('3. Select Party QA_Supplier, Enter', async () => {
      await app.click('[formcontrolname="ledgerName"]', { note: 'Party Name' });
      await app.press('Enter', { unlessText: 'Select Party' });
      await app.waitText('Select Party');
      await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', supplier, { insideModal: true, note: `Search ${supplier}` });
      await app.sleep(2.5);
      await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${supplier}"]`, { insideModal: true, note: supplier });
      await app.press('Enter');
      await app.sleep(3);
      await app.assertValue('[formcontrolname="ledgerName"]', supplier);
    });

    await test.step('4. Add QA_Item_GST12 (12%) Qty 1, Rate 100, Enter', async () => {
      await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open the item list on line 1' });
      await app.waitText('Select Item');
      await app.fill('input#searchItems', ITEM, { insideModal: true });
      await app.sleep(3);
      await app.press('Enter', { target: 'input#searchItems' });
      await app.sleep(3);
      await app.press('Control+a', { target: '#txt-quantity-0' });
      await app.fill('#txt-quantity-0', 1, { insideModal: true, note: 'Qty 1' });
      await app.press('Enter', { target: '#txt-quantity-0' });
      await app.sleep(1.5);
      await app.press('Enter', { target: '#txt-free-0', optional: true });
      await app.sleep(1.5);
      await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
      await app.fill('#txt-salePurchaseRate-0', 100, { insideModal: true, note: 'Rate 100' });
      await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
      await app.sleep(1.5);
      await app.click('#dontStore', { optional: true, insideModal: true });
      await app.press('Enter', { optional: true, target: '#txt-discount1-0', note: 'Enter' });
      await app.sleep(2);
    });

    await test.step('5. Read the order amount', async () => {
      await app.screenshot('TC_CPUR_107_exclusive');
      await app.assertVisible(pur.invoiceValue('112.00'), { note: 'Exclusive: amount = 100 + 12% = 112.00' });
    });

    await test.step('6. Open Settings again, select Inclusive, Esc, and read the amount of the same line', async () => {
      await app.formSetting(`${CALC} = Inclusive`);
      await app.sleep(2);
      await app.screenshot('TC_CPUR_107_inclusive');
      await app.assertVisible(pur.invoiceValue('100.00'), { note: 'Inclusive: amount = 100.00' });
      await app.assertText('89.29', { note: 'Inclusive: taxable 89.29' });
      if (!app.failed) expect(await taxShown(app), 'Inclusive: tax 10.71').toBeCloseTo(10.71, 2);
    });

    await test.step('7. Esc and discard the order', async () => {
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (orig) {
        await orderList(app);
        await app.press('F2', { note: 'A new order, to reach its Settings icon' });
        await app.sleep(2);
        await app.press('Escape', { optional: true });
        await app.sleep(1.5);
        await app.formSetting(`${CALC} = ${orig}`, { note: `Clean-up: ${CALC} back to ${orig}` });
        await pur.leaveBill(app);
      }
    });
  }
});
