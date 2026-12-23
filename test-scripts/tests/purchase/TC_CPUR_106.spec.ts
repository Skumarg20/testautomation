// TC_CPUR_106: Additional charges on a purchase order with 'Cursor wait on Additional Ledgers' = Wait on Tab   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (the case had no script).
// Selectors: purchase order create / save / delete, pending order window and 'Pending Order Item' from
// purchase/TC_PUR_001 (passed 19-Nov-2026); the window's Settings icon (#aControlRoomSetting) through app.formSetting;
// additional charges row (#txt-ledgerLinkID-N, 'Select Expense', #txt-percentage-N) and the footer 'Invoice Value' from
// lib/purchaseSteps.ts (additionalLedger, invoiceValue); the Edit icon (Grideditbtn) of a list row as omore.openPurchaseBill.
// Test data the script makes itself: a NEW supplier (QA_Sup_CPUR_106_<time>, the sheet's QA_Supplier) and its order
// QA_Item_GST12 qty 1 rate 1000 + Freight 10%.
// Data notes: company QA GST Billing General (os.COMPANY); 'Purchase Order' = Yes and 'Load Pending Orders' (purchase
// '#2') = Selection (fixture puts them back). The expense ledger 'Freight' is master data of the company (precondition).
// The order window setting 'Cursor wait on Additional Ledgers in Billing' is read first and set back in the clean-up.
// QUESTION: the sheet does not say whether GST is added on the freight; the new supplier is not GST-registered, so the
// order total is expected to rise by exactly the freight 100.00.
// QUESTION: refs say it is UNVERIFIED whether the freight row is carried into the converted bill; the sheet's expected is asserted.
// Destructive: creates a supplier and an order; the converted bill is left unsaved; the order is deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const CURSOR = 'Cursor wait on Additional Ledgers in Billing';
const ORDER_ROW = (supplier: string) => `(//div[@role="row"][@row-index][.//div[@col-id="tmp_LedgerName" and normalize-space()="${supplier}"]])`;
const PENDING_WIN = '(//ngb-modal-window[contains(.,"Pending") and contains(.,"Order") and not(contains(.,"Pending Order Item"))])[last()]';
const FREIGHT_ROW = 'xpath=//div[@role="row"][.//div[@col-id="ledgerLinkID"][contains(.,"Freight")]]';
const INVOICE_VALUE = 'xpath=(//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")])[1]';

async function newSupplier(app: App, name: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await omore.createSupplier(app, name);
  await pur.leaveBill(app);
}

async function orderList(app: App): Promise<void> {
  await pur.purchaseMenu(app, 'Order');
  await app.waitText('Purchase Order List');
  await app.sleep(2);
}

/** Close the open screen-settings panel (the same close button app.formSetting uses). */
async function closePanel(app: App): Promise<void> {
  await app.page.evaluate(() => {
    const b = ([...document.querySelectorAll('button.itemcontrolClose')] as HTMLElement[]).find((e) => {
      const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= window.innerWidth;
    });
    if (b) b.click();
  });
  await app.sleep(1);
}

/** Value shown now for the screen setting `label` (Settings icon of the open window). */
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

const amount = async (app: App) => os.num(await app.page.locator(INVOICE_VALUE).innerText().catch(() => ''));

test("Additional charges on a purchase order with 'Cursor wait on Additional Ledgers' = Wait on Tab → Purchase > Order (+) → Settings: Wait on Tab → new supplier, QA_Item_GST12 1 x 1000 → Tab → Space → Freight 10% → Save → reopen: Freight row → convert into a bill: freight carried",
  { tag: ['@TC_CPUR_106', '@p3', '@purchase', '@order'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_106', createsData: true });
  const supplier = os.freshName('QA_Sup_CPUR_106');
  let orig = '';
  let goods = 0;

  await app.useCompany(os.COMPANY);
  await app.setSetting('Purchase Order = Yes');
  await app.setSetting('Load Pending Orders #2 = Selection');
  await td.ensureItem(app, ITEM);
  await newSupplier(app, supplier);

  try {
    await test.step("1. Open Purchase > Order (+); the 'Purchase Order' window opens", async () => {
      await orderList(app);
      await app.press('F2', { note: 'Create (+)' });
      await app.waitText('Select Party');
      await app.sleep(1.5);
      await app.press('Escape', { note: 'Close the party list to reach the Settings icon' });
      await app.sleep(1.5);
    });

    await test.step("2. Click the Settings icon; set 'Cursor wait on Additional Ledgers in Billing' = Wait on Tab; press Esc", async () => {
      orig = await formSettingNow(app, CURSOR);
      await app.formSetting(`${CURSOR} = Wait on Tab`, { note: 'Wait on Tab (set back in the clean-up)' });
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

    await test.step('4. Add QA_Item_GST12 qty 1 rate 1000', async () => {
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
      await app.fill('#txt-salePurchaseRate-0', 1000, { insideModal: true, note: 'Rate 1000' });
      await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
      await app.sleep(1.5);
      await app.click('#dontStore', { optional: true, insideModal: true });
      await app.click('#txt-discount1-0', { optional: true, note: 'Disc cell (cursor stays on the line)' });
      goods = await amount(app);
      await app.note(`Order amount before charges: ${goods}`);
    });

    await test.step('5. Press Tab: the cursor moves to the other charges (Other head) row', async () => {
      await app.press('Tab', { note: 'Tab' });
      await app.sleep(1.5);
      const id = await app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.id || '');
      await app.note(`Focus after Tab: #${id}`);
      expect(id, 'the cursor is on the other charges (ledger) cell').toMatch(/^txt-ledgerLinkID-\d+$/);
    });

    await test.step("6. Press Space bar; in 'Select Expense' pick Freight", async () => {
      await app.press('Space', { note: 'Spacebar' });
      await app.waitText('Select Expense');
      await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Freight', { optional: true, insideModal: true, note: 'Search Freight' });
      await app.sleep(1.5);
      await app.click('xpath=(//ngb-modal-window//div[@col-id][normalize-space()="Freight"])[1]', { insideModal: true, note: 'Freight' });
      await app.press('Enter');
      await app.sleep(1.5);
    });

    await test.step('7. Type 10% and press Enter', async () => {
      const id = await app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.id || '');
      const row = (/(\d+)$/.exec(id) || ['', ''])[1];
      const pct = row ? `#txt-percentage-${row}` : 'xpath=(//input[starts-with(@id,"txt-percentage-")])[last()]';
      await app.press('Control+a', { target: pct });
      await app.fill(pct, 10, { note: '10%' });
      await app.press('Enter', { target: pct });
      await app.sleep(2);
      await app.assertVisible(`${FREIGHT_ROW}[contains(.,"100.00")]`, { note: 'Freight row 10% = 100.00' });
      const total = await amount(app);
      await app.note(`Order amount with freight: ${total}`);
      expect(total - goods, 'the order total includes the freight 100.00').toBeCloseTo(100, 2);
    });

    await test.step('8. Click Save and note the order number', async () => {
      const no = await app.page.locator('[formcontrolname="entryNo"]').first().inputValue().catch(() => '');
      await app.note(`Order No.: ${no || '(not read)'}`);
      const toasts = os.watchToasts(app);
      await app.press('F10', { note: 'Save' });
      await app.sleep(2.5);
      await app.press('F10', { unlessText: 'Select Party', optional: true, note: 'Save (second F10)' });
      await app.waitText('Select Party', { note: 'Order saved; a new order opens' });
      await app.note(`Save said: ${await toasts()}`);
      await app.press('Escape');
      await app.sleep(1.5);
    });

    await test.step('9. Reopen the order from the Purchase Order list and look at the charges', async () => {
      await orderList(app);
      await app.click(`xpath=${ORDER_ROW(supplier)}[1]//button[starts-with(@id,"Grideditbtn") or contains(@class,"edit")]`, { note: 'Edit the order' });
      await app.sleep(5);
      await os.okAlerts(app);
      await app.screenshot('TC_CPUR_106_order');
      await app.assertVisible(`${FREIGHT_ROW}[contains(.,"100.00")]`, { note: 'Reopened order still shows the Freight row (100.00)' });
      await pur.leaveBill(app);
    });

    await test.step('10. Convert it: Purchase > Bill (+), QA_Supplier, Invoice No., tick the order, Save, Save; look at the charges of the bill', async () => {
      await pur.home(app);
      await app.press('Alt+p', { note: 'Alt+P: new Purchase Bill' });
      await app.waitText('Select Party');
      await app.sleep(2);
      await pur.pickParty(app, supplier);
      await app.fill('input[id^="txtentryNo"]', `QA-PB-${supplier.slice(-8)}`, { note: 'Invoice No.' });
      await app.press('Enter');
      await app.sleep(1.5);
      await app.press('Enter', { note: 'Invoice Date: today' });
      await app.sleep(2);
      await app.assertVisible(`xpath=${PENDING_WIN}`, { note: 'The pending order window opens' });
      await app.click(`xpath=(${PENDING_WIN}//div[@role="row"][@row-index])[1]//div[@col-id="entryNo"]`, { insideModal: true, note: 'The test order' });
      await app.press('Space', { note: 'Tick the order' });
      await app.sleep(1);
      await app.press('F10', { note: 'Save' });
      await app.waitText('Pending Order Item');
      await app.sleep(1.5);
      await app.press('F10', { note: 'Save' });
      await app.sleep(3);
      await app.screenshot('TC_CPUR_106_bill');
      await app.assertVisible(`${FREIGHT_ROW}[contains(.,"100.00")]`, { note: 'The converted bill shows the freight from the order' });
      await pur.leaveBill(app);                      // the bill is not saved
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      // the order window's setting back to what it was
      if (orig) {
        await orderList(app);
        await app.press('F2', { note: 'A new order, to reach its Settings icon' });
        await app.sleep(2);
        await app.press('Escape', { optional: true });
        await app.sleep(1.5);
        await app.formSetting(`${CURSOR} = ${orig}`, { note: `Clean-up: ${CURSOR} back to ${orig}` });
        await pur.leaveBill(app);
      }
      // delete the test order
      await orderList(app);
      await app.click(`xpath=${ORDER_ROW(supplier)}[1]//div[@col-id="tmp_LedgerName"]`, { optional: true });
      await app.click(`xpath=${ORDER_ROW(supplier)}[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { optional: true });
      await app.sleep(1.5);
      await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { optional: true, insideModal: true });
      await app.sleep(2);
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(4);
      await pur.home(app);
    });
  }
});
