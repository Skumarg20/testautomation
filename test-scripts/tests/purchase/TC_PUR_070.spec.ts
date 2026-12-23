// TC_PUR_070: Odd paise base (333.33 x 5%, 250.10 x 5%, 0.50 x 5%)   (P2)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bill open / party / header / item line from lib/purchaseSteps.ts (TC_CPUR_061, live 15-Dec-2026);
// footer tax rows pur.taxValue and Invoice Value pur.invoiceValue (TC_COTH_173 passed); 'Goods Value' uses the same
// footer layout as Invoice Value (not seen live: may need a fix on the first run).
// Company: QA GST Billing General (os.COMPANY, the GST company of the live purchase specs) instead of the sheet's
// QA GST Computer Hardware (no QA purchase data recorded there).
// Test data the script makes itself: a NEW registered supplier (QA_Supp_PUR_070_<time>, test GSTIN, company's state ->
// CGST + SGST). Item QA_Item_GST5 is made only when missing (td.ensureItem; it must carry GST 5%).
// Expected values are the sheet's (each tax line rounded half up to 3 decimals) - the sheet marks them UNVERIFIED.
// Precondition 'Calculation Type in Purchase' = Exclusive (CR 130) has no readable Control Room label ('107' in
// backend/config/control_room.json): it is read in the bill's Settings (cog) window, set there only when it is not
// Exclusive, and then put back in the clean-up.
// Not destructive: the bill is closed with Esc + Yes, nothing is saved (only the supplier master is created).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST5';

/** Footer value box next to `label` (same layout as pur.invoiceValue) showing `v`. */
const footer = (label: string, v: string) =>
  `xpath=//div[contains(@class,"bill-value-text")][contains(.,"${label}")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"${v}")]`;

/** A NEW registered supplier: created from Select Party of a purchase bill left unsaved, then given a test GSTIN. */
async function newRegisteredSupplier(app: App, name: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, name);
  await pur.leaveBill(app);
  await td.ensureSupplierGstin(app, name, '', `AAACQ${String(Date.now()).slice(-4)}R`);
}

/** Value of a setting in the bill's Settings (cog) window ('Purchase Bill Setting'); the window is closed again. */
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

/** Rate cell of line 1: double-click, Ctrl+A, type, Enter. */
async function changeRate(app: App, rate: string): Promise<void> {
  await app.dblclick('xpath=(//div[@row-index="0"]//div[@col-id="salePurchaseRate"])[1]', { note: 'Rate cell of line 1' });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', rate, { note: `Rate ${rate}` });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.sleep(1);
}

/** The footer for one rate: Goods Value, CGST = SGST, no IGST, Invoice Value (all from the sheet). */
async function checkFooter(app: App, goods: string, half: string, invoice: string, shot: string): Promise<void> {
  await app.screenshot(shot);
  await app.assertVisible(footer('Goods Value', goods), { note: `Goods Value ${goods}` });
  await app.assertVisible(pur.taxValue('CGST', half), { note: `CGST ${half}` });
  await app.assertVisible(pur.taxValue('SGST', half), { note: `SGST ${half} (CGST always equals SGST)` });
  await app.assertNotVisible('xpath=//div[normalize-space()="IGST"]', { note: 'No IGST row for an intra-state supplier' });
  await app.assertVisible(pur.invoiceValue(invoice), { note: `Invoice Value ${invoice} (3 decimals before save)` });
}

test('Odd paise base (333.33 x 5%, 250.10 x 5%, 0.50 x 5%) → new registered supplier → QA_Item_GST5 Qty 1 → Rate 333.33: CGST 8.333 + SGST 8.333, Invoice 349.996 → Rate 250.10: 6.253 + 6.253, 262.606 → Rate 0.50: 0.013 + 0.013, 0.526 → Esc + Yes → nothing saved',
  { tag: ['@TC_PUR_070', '@p2', '@purchase', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_070', createsData: true });
  const supplier = os.freshName('QA_Supp_PUR_070');
  const inv = os.freshName('QA070');
  const CALC = 'Calculation Type in Purchase';
  let calcWas = '';

  await test.step('1. Log in and open company QA GST Computer Hardware', async () => {
    await app.useCompany(os.COMPANY);   // see the company note at the top
    await td.ensureItem(app, ITEM);
    await newRegisteredSupplier(app, supplier);
  });

  try {
    await test.step('2. Press Alt+P (or Purchase > Bill > Create/F2): a new purchase bill opens with the "Select Party" window', async () => {
      await pur.home(app);
      await app.press('Alt+p', { note: 'Alt+P' });
      await app.waitText('Select Party');
      await app.sleep(2);
    });

    await test.step('3-4. In Select Party pick QA_Supplier and press Enter; in "How would you like to create your purchase bill?" click "Start Manual Entry"', async () => {
      await pur.pickParty(app, supplier);   // pickParty clicks 'Start Manual Entry' when asked
      await app.assertValue('[formcontrolname="ledgerName"]', supplier);
    });

    await test.step('5. In Invoice No. type QA-070-1 and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);     // a new Invoice No. per run (a fixed QA-070-1 repeats across runs)
      // precondition: Calculation Type in Purchase = Exclusive (the default). It is a setting of the bill's Settings
      // (cog) window, not a Control Room row the fixture knows: read here, set when needed, put back in the clean-up.
      calcWas = await screenSetting(app, CALC);
      if (calcWas && calcWas !== 'Exclusive') await app.formSetting(`${CALC} = Exclusive`);
    });

    await test.step('6. In Product (line 1) type QA_Item_GST5 and pick it; Qty = 1, Free = 0, Rate = 333.33, press Enter to commit the line', async () => {
      await pur.itemLine(app, 0, ITEM, 1, 0, '333.33');
    });

    await test.step('7. Read the footer: Goods Value, Tax Info (CGST / SGST) and Invoice Value; write them down', async () => {
      // 333.33 x 5% = 16.6665, each half 8.33325 -> 8.333 (half up, 3 dp); 333.33 + 16.666 = 349.996
      await checkFooter(app, '333.33', '8.333', '349.996', 'TC_PUR_070_333');
    });

    await test.step('8. Change the line Rate to 250.10 (double-click the Rate cell, Ctrl+A, type, Enter) and read the footer again', async () => {
      await changeRate(app, '250.10');
      // 250.10 x 5% = 12.505, each half 6.2525 -> 6.253; 250.10 + 12.506 = 262.606
      await checkFooter(app, '250.10', '6.253', '262.606', 'TC_PUR_070_250');
    });

    await test.step('9. Change the line Rate to 0.50 and read the footer again (if "Are you sure you want to go with 0 rate?" appears, you typed 0: re-type 0.50)', async () => {
      await changeRate(app, '0.50');
      expect(await os.seen(app, 'go with 0 rate'), '0.50 is not taken as a zero rate').toBe(false);
      // 0.50 x 5% = 0.025, each half 0.0125 -> 0.013; 0.50 + 0.026 = 0.526
      await checkFooter(app, '0.50', '0.013', '0.526', 'TC_PUR_070_050');
    });
  } finally {
    await test.step('10. Press Esc (Close) and answer Yes to close the bill without saving', async () => {
      await app.cleanup(async () => {
        if (calcWas && calcWas !== 'Exclusive') await app.formSetting(`${CALC} = ${calcWas}`, { note: `put ${CALC} back to ${calcWas}` });
        await pur.leaveBill(app);
      });
      if (app.failed) return;
      // expected: nothing is saved - the bill is not in Purchase > Bill list
      await pur.purchaseBillList(app);
      await app.fill('#SearchBox >> visible=true', inv.slice(0, 16), { optional: true, note: `Search ${inv}` });
      await app.sleep(2.5);
      expect(await app.page.locator(pur.billRow(inv)).count(), 'the bill is not in the Purchase > Bill list').toBe(0);
      await os.home(app);
    });
  }
});
