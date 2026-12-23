// TC_CPUR_108: Purchase order free column and bill discount follow the order's own settings   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: Purchase > Order list / Create from purchase/TC_PUR_001 (passed 19-Nov-2026); the window's Settings icon
// (#aControlRoomSetting) and select settings through app.formSetting; grid header cells (ag-header-cell) as TC_CPUR_081.
// TODO live: the 'Ask Bill Discount & Item Discount' tick boxes of the settings panel are not recorded; the box whose
// label is exactly 'Bill Discount' under that heading is used.
// Test data the script makes itself: a NEW supplier (QA_Sup_CPUR_108_<time>, the sheet's QA_Supplier). Nothing is saved.
// Data notes: company QA GST Billing General (os.COMPANY); 'Purchase Order' = Yes (fixture puts it back). The order
// window's 'Free Quantity Required in Purchase' and its Bill Discount tick are read first and set back in the clean-up.
// Expected 3 is proven by the Purchase Bill window's own 'Free Quantity Required in Purchase', read before and after.
// Destructive: creates a supplier; the order is discarded.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const FREE = 'Free Quantity Required in Purchase';
const FREE_HEAD = 'xpath=//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Free"]';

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

/** Purchase > Order > Create, with the party list closed (the Settings icon is reachable). */
async function newOrderNoParty(app: App): Promise<void> {
  await orderList(app);
  await app.press('F2', { note: 'Create (+)' });
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await app.press('Escape', { note: 'Close the party list to reach the Settings icon' });
  await app.sleep(1.5);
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

async function openPanel(app: App, label: string): Promise<void> {
  await app.click('#aControlRoomSetting', { note: 'Settings icon' });
  await app.sleep(2);
  if (!(await app.page.getByText(label, { exact: false }).first().isVisible().catch(() => false))) {
    await app.clickText('Advance Setting', { note: 'Advance Setting' });
    await app.sleep(1.5);
  }
}

async function formSettingNow(app: App, label: string): Promise<string> {
  await openPanel(app, label);
  const sel = app.page.locator(`xpath=//*[normalize-space(text())="${label}"]/ancestor::*[.//select][1]//select`).first();
  const v = await sel.evaluate((e) => { const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim(); });
  await closePanel(app);
  await app.note(`Screen setting ${label} is '${v}'`);
  return v;
}

/** Settings panel: tick (`want` true) or untick the 'Bill Discount' box of 'Ask Bill Discount & Item Discount'. Returns its state before. */
async function billDiscountTick(app: App, want: boolean): Promise<boolean> {
  await openPanel(app, 'Ask Bill Discount');
  const before = await app.page.evaluate(() => {
    document.querySelectorAll('[data-qa-bd]').forEach((e) => e.removeAttribute('data-qa-bd'));
    const head = ([...document.querySelectorAll('body *')] as HTMLElement[]).find((e) => e.children.length === 0
      && /Ask Bill Discount/i.test(e.textContent || '') && e.getClientRects().length);
    let c: HTMLElement | null = head || null;
    while (c && !c.querySelector('input[type=checkbox]')) c = c.parentElement;
    if (!c) return null;
    const box = ([...c.querySelectorAll('input[type=checkbox]')] as HTMLInputElement[]).find((b) =>
      /^\s*Bill Discount\s*$/i.test((b.closest('label')?.textContent || b.parentElement?.textContent || '')));
    if (!box) return null;
    box.setAttribute('data-qa-bd', '1');
    return box.checked;
  });
  expect(before, "the 'Bill Discount' box under 'Ask Bill Discount & Item Discount' is in the settings panel").not.toBeNull();
  if (before !== want) await app.click('[data-qa-bd="1"]', { note: `${want ? 'Tick' : 'Untick'} Bill Discount` });
  await app.sleep(1);
  expect(await app.page.locator('[data-qa-bd="1"]').isChecked(), `Bill Discount is ${want ? 'ticked' : 'unticked'}`).toBe(want);
  await closePanel(app);
  return Boolean(before);
}

const billDiscShown = async (app: App) => app.page.getByText(/Bill Disc/i).filter({ visible: true }).count();

test("Purchase order free column and bill discount follow the order's own settings → Purchase > Order (+) → Settings: Free Quantity Yes, Bill Discount ticked → new supplier + QA_Item_GST12 → Free column and Bill Discount shown → Free No, Bill Discount unticked → both hidden → bill window setting unchanged",
  { tag: ['@TC_CPUR_108', '@p3', '@purchase', '@order'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_108', createsData: true });
  const supplier = os.freshName('QA_Sup_CPUR_108');
  let origFree = '';
  let origBd: boolean | null = null;

  await app.useCompany(os.COMPANY);
  await app.setSetting('Purchase Order = Yes');
  await td.ensureItem(app, ITEM);
  await newSupplier(app, supplier);
  // the Purchase Bill window's own Free Quantity setting before the test (expected 3)
  await pur.newPurchaseBill(app);
  await app.press('Escape', { note: 'Close the party list' });
  await app.sleep(1.5);
  const billFreeBefore = await formSettingNow(app, FREE);
  await pur.leaveBill(app);

  try {
    await test.step('1. Open Purchase > Order (+)', async () => {
      await newOrderNoParty(app);
    });

    await test.step('2-3. Click the Settings icon; set \'Free Quantity Required in Purchase\' = Yes', async () => {
      origFree = await formSettingNow(app, FREE);
      await app.formSetting(`${FREE} = Yes`, { note: 'Order window: Free Quantity = Yes (set back in the clean-up)' });
    });

    await test.step("4. In 'Ask Bill Discount & Item Discount' tick Bill Discount; press Esc", async () => {
      origBd = await billDiscountTick(app, true);
    });

    await test.step('5. Select QA_Supplier and add QA_Item_GST12; look at the grid columns and the footer', async () => {
      await app.click('[formcontrolname="ledgerName"]', { note: 'Party Name' });
      await app.press('Enter', { unlessText: 'Select Party' });
      await app.waitText('Select Party');
      await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', supplier, { insideModal: true, note: `Search ${supplier}` });
      await app.sleep(2.5);
      await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${supplier}"]`, { insideModal: true, note: supplier });
      await app.press('Enter');
      await app.sleep(3);
      await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open the item list on line 1' });
      await app.waitText('Select Item');
      await app.fill('input#searchItems', ITEM, { insideModal: true });
      await app.sleep(3);
      await app.press('Enter', { target: 'input#searchItems' });
      await app.sleep(3);
      await app.assertVisible(`xpath=//div[@row-index="0"]//div[contains(.,"${ITEM}")]`);
      await app.screenshot('TC_CPUR_108_on');
      await app.assertVisible(FREE_HEAD, { note: 'On: a Free column is shown in the item grid' });
      if (!app.failed) expect(await billDiscShown(app), 'On: a Bill Discount field is shown in the order').toBeGreaterThan(0);
    });

    await test.step('6. Open Settings again, set Free Quantity = No and untick Bill Discount, Esc', async () => {
      await app.formSetting(`${FREE} = No`);
      await billDiscountTick(app, false);
    });

    await test.step('7. Look at the grid and footer again; Esc without saving', async () => {
      await app.sleep(2);
      await app.screenshot('TC_CPUR_108_off');
      if (!app.failed) {
        expect(await app.page.locator(FREE_HEAD).filter({ visible: true }).count(), 'Off: the Free column is hidden').toBe(0);
        expect(await billDiscShown(app), 'Off: the Bill Discount field is hidden').toBe(0);
      }
      await pur.leaveBill(app);
    });

    // expected 3: the Purchase Bill window settings are not changed by this
    await pur.newPurchaseBill(app);
    await app.press('Escape', { note: 'Close the party list' });
    await app.sleep(1.5);
    if (!app.failed) expect(await formSettingNow(app, FREE), "the Purchase Bill window's Free Quantity setting is not changed").toBe(billFreeBefore);
    await pur.leaveBill(app);
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (origFree || origBd !== null) {
        await newOrderNoParty(app);
        if (origFree) await app.formSetting(`${FREE} = ${origFree}`, { note: `Clean-up: ${FREE} back to ${origFree}` });
        if (origBd !== null) await billDiscountTick(app, origBd);
        await pur.leaveBill(app);
      }
    });
  }
});
