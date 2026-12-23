// TC_CPUR_126: Purchase challan with Bill Discount and purchase type settings of its own window   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml (old AI robot steps, never run: read for the settings icon and the
//   Bill Discount tick box only) + backend/config/case_details.json (the sheet steps below, word for word, and the
//   expected results). careportal 303120 ('Purchase Challan Settings').
// Test data: none saved (the challan is left with Esc). QA_Supplier must be registered (td.ensureSupplierGstin) for 12%.
// Settings: the window's own settings are read first and set back in the clean-up to what they were: the Bill Discount
//   tick box, 'Calculation Type' and 'Ask Purchase Type at the time of Billing?' (crUi.readFormSetting / app.formSetting).
// Data notes: 112.00 = 1 x 100 + 12% needs GST: company QA GST Billing General (os.COMPANY), as purchase/TC_CPUR_061.
// TODO live: the Bill Discount tick box of 'Ask Bill Discount & Item Discount' is found by its label (old robot xpath);
//   Purchase Type box input[id^="txtSaleType"] and Bill Discount box input[id^="txtbillDiscountPercentage"] are the ids
//   of backend/knowledge/purchase.yaml (purchase bill header / footer).
// Destructive: changes window settings and puts them back; no documents saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as crUi from '../../lib/crUi';

// ---------------------------------------------------------------- local helpers
const SUP = 'QA_Supplier';
const ITEM = 'QA_Item_GST12';
const PT = 'Ask Purchase Type at the time of Billing?';
const CALC = 'Calculation Type';
const TYPE_BOX = 'input[id^="txtSaleType"] >> visible=true';
const BILL_DISC_BOX = 'input[id^="txtbillDiscountPercentage"] >> visible=true';
const BILL_DISC_TICK = 'xpath=(//label[contains(normalize-space(),"Bill Discount")]/preceding-sibling::input[@type="checkbox"] | //input[@type="checkbox"][following-sibling::*[contains(normalize-space(),"Bill Discount")]])[1]';

/** Purchase > Challan > Create: the 'Purchase Challan' window; its party list closed (to reach the Settings icon). */
async function newChallanWindow(app: App): Promise<void> {
  await pur.purchaseMenu(app, 'Challan');
  await app.waitText('Purchase Challan List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create (F2)' });
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.press('Escape', { ifText: 'Select Party', note: 'Close the party list to reach the Settings icon' });
  await app.sleep(1);
}

/** Settings icon > the Bill Discount tick box: read it and, when `want` is given, set it; the panel is closed again. */
async function billDiscountTick(app: App, want?: boolean): Promise<boolean | null> {
  if (app.failed) return null;
  await app.click('#aControlRoomSetting', { note: "Settings icon ('Purchase Challan Settings')" });
  await app.sleep(2);
  const box = app.page.locator(BILL_DISC_TICK);
  const before = await box.isChecked({ timeout: 5000 }).catch(() => null);
  await app.note(`Bill Discount tick box: ${before === null ? '(not found)' : before ? 'ticked' : 'not ticked'}`);
  if (want !== undefined && before !== want) await app.click(BILL_DISC_TICK, { note: `${want ? 'Tick' : 'Untick'} Bill Discount` });
  await app.sleep(1);
  await app.page.evaluate(`() => { const b = [...document.querySelectorAll('button.itemcontrolClose')].find(e => {
    const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= window.innerWidth; });
    if (b) b.click(); }`).catch(() => undefined);
  await app.sleep(1);
  return before;
}
// ---------------------------------------------------------------- end of local helpers

test('Purchase challan with Bill Discount and purchase type settings of its own window → Purchase Challan Settings: Bill Discount ticked, Calculation Type Exclusive, Ask Purchase Type Yes → QA_Supplier → Purchase Type field → 1 x 100 at 12% = 112.00 → Bill Discount field in the footer',
  { tag: ['@TC_CPUR_126', '@p3', '@purchase', '@challan', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_126', createsData: false });
  const orig: { tick: boolean | null; calc: string; pt: string } = { tick: null, calc: '', pt: '' };
  let changed = false;

  try {
    await test.step("1. Open Purchase > Challan, click Create; the 'Purchase Challan' window opens", async () => {
      await app.useCompany(os.COMPANY);
      await td.ensureSupplierGstin(app, SUP);
      await td.ensureItem(app, ITEM);
      await newChallanWindow(app);
      if (!app.failed) {
        orig.calc = await crUi.readFormSetting(app.page, CALC);
        orig.pt = await crUi.readFormSetting(app.page, PT);
        await app.note(`Before the test: ${CALC} '${orig.calc}', ${PT} '${orig.pt}'`);
      }
    });

    await test.step("2-3. Click the Settings icon ('Purchase Challan Settings'); in 'Ask Bill Discount & Item Discount' tick Bill Discount", async () => {
      orig.tick = await billDiscountTick(app, true);
      changed = true;
      if (!app.failed) expect(orig.tick, "the 'Bill Discount' tick box is in the window's settings").not.toBeNull();
    });

    await test.step('4. Calculation Type = Exclusive', async () => {
      await app.formSetting(`${CALC} = Exclusive`);
    });

    await test.step("5. Advance Setting: 'Ask Purchase Type at the time of Billing?' = Yes; press Esc", async () => {
      await app.formSetting(`${PT} = Yes`);
    });

    await test.step('6. Select QA_Supplier; look for the Purchase Type field', async () => {
      await app.click('[formcontrolname="ledgerName"] >> visible=true', { note: 'Party Name' });
      await app.press('Space', { note: 'Open Select Party' });
      await app.waitText('Select Party');
      await td.pickOrCreateSupplier(app, SUP);
      await pur.closePendingWindow(app);
      await app.assertVisible(TYPE_BOX, { note: 'Purchase Type field is shown in the challan' });
    });

    await test.step('7. Add QA_Item_GST12 qty 1 rate 100 and read the amount', async () => {
      await pur.itemLine(app, 0, ITEM, 1, 0, 100);
      await app.screenshot('TC_CPUR_126');
      await app.assertVisible(pur.invoiceValue('112.00'), { note: 'Amount for 1 x 100 at 12% is 112.00' });
    });

    await test.step('8. Look for the Bill Discount field in the footer; Esc without saving', async () => {
      await app.assertVisible(BILL_DISC_BOX, { note: 'Bill Discount field is shown in the challan' });
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (!changed) return;
      await newChallanWindow(app);
      if (orig.tick !== null) await billDiscountTick(app, orig.tick);
      if (orig.calc) await app.formSetting(`${CALC} = ${orig.calc}`);
      if (orig.pt) await app.formSetting(`${PT} = ${orig.pt}`);
      await pur.leaveBill(app);
    });
  }
});
