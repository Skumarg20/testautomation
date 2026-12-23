// TC_CPUR_028: Calculation type chosen in a purchase bill is kept when the bill is modified   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bill, list find / open (pur.findBill / pur.openBill) from lib/purchaseSteps.ts (TC_CPUR_061, live
// 15-Dec-2026); footer tax rows (as pur.taxValue) and Invoice Value (as pur.invoiceValue) read as numbers; Ctrl+R
// switches the bill's calculation type (sheet; backend/knowledge purchase B1/B2).
// The precondition 'Calculation Type in Purchase' = Exclusive (CR 130) has no readable Control Room label (listed as
// '107' in backend/config/control_room.json): it is read in the bill's Settings (cog) window, set there when needed and
// put back in the clean-up.
// QUESTION: where the bill shows its calculation type is not recorded; 'still Inclusive' is proven by the re-opened
// bill's figures (taxable 892.86, GST 107.14, Invoice Value 1,000.00 - Exclusive would be 1,000 + 120 = 1,120.00).
// Company: QA GST Billing General (os.COMPANY) - GST is needed; the sheet's QA Billing General has none.
// Test data the script makes itself: a NEW registered supplier (QA_Supp_CPUR_028_<time>, test GSTIN); Invoice No.
// QA028_<time> (the sheet's QA-CPUR-028 repeats across runs).
// Destructive: saves a purchase bill, deleted at the end (QA company only).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const CALC = 'Calculation Type in Purchase';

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

/** Footer numbers: GST (CGST + SGST) and Invoice Value; taxable = Invoice Value - GST. */
async function footer(app: App, tag: string): Promise<{ taxable: number; gst: number; invoice: number }> {
  const tax = (t: string) => `xpath=(//div[normalize-space()="${t}"]/following-sibling::div[1])[1]`;
  const inv = 'xpath=(//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")])[1]';
  await app.screenshot(`TC_CPUR_028_${tag}`);
  const gst = os.num(await app.readValue(tax('CGST'), `cgst_${tag}`)) + os.num(await app.readValue(tax('SGST'), `sgst_${tag}`));
  const invoice = os.num(await app.readValue(inv, `inv_${tag}`, { note: 'Invoice Value' }));
  const f = { taxable: Math.round((invoice - gst) * 100) / 100, gst: Math.round(gst * 100) / 100, invoice };
  await app.note(`Footer ${tag}: ${JSON.stringify(f)}`);
  return f;
}

test('Calculation type chosen in a purchase bill is kept when the bill is modified → Calculation Type in Purchase = Exclusive → QA_Item_GST12 10 x 100 → Ctrl+R Inclusive: taxable 892.86, GST 107.14, Invoice 1,000.00 → save → Edit: still Inclusive, Invoice Value 1,000.00 (not 1,120.00)',
  { tag: ['@TC_CPUR_028', '@p2', '@purchase', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_028', createsData: true });
  const supplier = os.freshName('QA_Supp_CPUR_028');
  const inv = os.freshName('QA028');
  let calcWas = '';
  let saved = false;

  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);   // see the company note at the top
      await td.ensureItem(app, ITEM);
      // live 21-Dec-2026 run 1: QA_Item_GST12 was taxed 5% at rate 100 (Invoice Value not 1,120.00): its Tax Category is
      // checked (and set to 12% when it is another one) first
      await td.ensureItemTax(app, ITEM, 'GST Sale - 12%');
      await app.useCompany(os.COMPANY);
      await newRegisteredSupplier(app, supplier);
    });

    await test.step("2. Open Purchase > Bill and click Create (F2), or press Alt+P: a new Purchase Bill opens with the 'Select Party' window", async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step("3. In Select Party pick QA_Supplier_Reg and press Enter (if 'How would you like to create your purchase bill?' appears, click 'Start Manual Entry'; close any pending order / challan window with Esc)", async () => {
      await pur.pickParty(app, supplier);
      await pur.closePendingWindow(app);
      await app.assertValue('[formcontrolname="ledgerName"]', supplier);
    });

    await test.step('4. Invoice No.: type QA-CPUR-028 and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
      // precondition: Calculation Type in Purchase = Exclusive (see the header)
      calcWas = await screenSetting(app, CALC);
      if (calcWas && calcWas !== 'Exclusive') await app.formSetting(`${CALC} = Exclusive`);
    });

    await test.step("5. Line 1: Product = QA_Item_GST12 (Enter), Qty 10 (Enter), Free 0 (Enter), Rate 100 (Enter); if the 'Batch Details' window opens for a new batch, type M.R.P. 150 and press Enter", async () => {
      await pur.itemLine(app, 0, ITEM, 10, 0, 100, 150);
      await app.assertVisible(pur.invoiceValue('1,120.00'), { note: 'Exclusive first: Invoice Value 1,120.00' });
    });

    await test.step('6. Press Ctrl+R to switch this bill to Inclusive; read Goods Value, Tax Info and Invoice Value', async () => {
      // live 19-Dec-2026 (run 1, TC_CPUR_028_before_save.png): the app answered 'Calculation Type Changed To Exclusive' and
      // the bill stayed 1,120.00 - Ctrl+R toggles, and the step's one retry most likely pressed it twice. Press it exactly
      // once (raw keyboard, no retry), read the app's message, and toggle again only when it says Exclusive.
      const ctrlR = os.watchToasts(app);
      await app.page.keyboard.press('Control+r');
      await app.sleep(2);
      let said = await ctrlR();
      if (/Changed To Exclusive/i.test(said) && !/Changed To Inclusive/i.test(said)) {
        await app.note(`Ctrl+R said: ${said.trim()} - pressing it once more`);
        const again = os.watchToasts(app);
        await app.page.keyboard.press('Control+r');
        await app.sleep(2);
        said = await again();
      }
      await app.note(`Ctrl+R: ${said.trim() || '(no message)'}`);
      expect(said, 'Ctrl+R switches this bill to Inclusive').toMatch(/Changed To Inclusive/i);
      const f = await footer(app, 'before_save');
      expect(f.taxable, 'Inclusive 10 x 100: taxable 892.86').toBeCloseTo(892.86, 2);
      expect(f.gst, 'GST 107.14').toBeCloseTo(107.14, 2);
      expect(f.invoice, 'Invoice Value 1,000.00').toBeCloseTo(1000, 2);
    });

    await test.step('7. Press F10 / End to save; if a confirmation window shows, click Save', async () => {
      const toasts = os.watchToasts(app);
      await pur.savePurchaseBill(app);
      for (let t = 0; t < 20 && !/Purchase Bill saved successfully/i.test(await toasts()); t++) await app.sleep(0.5);
      saved = /Purchase Bill saved successfully/i.test(await toasts());
      expect(saved, 'the bill is saved').toBe(true);
      await pur.leaveBill(app);
    });

    await test.step('8. Open Purchase > Bill, search QA-CPUR-028 and click the Edit icon', async () => {
      await pur.findBill(app, inv);
      await app.assertVisible(`${pur.billRow(inv)}[.//div[@col-id="totaliteminvoice"][contains(.,"1,000.00")]]`, { note: 'List Amount 1,000.00' });
      await pur.openBill(app, inv);
    });

    await test.step('9. Read the calculation type and the footer totals', async () => {
      const f = await footer(app, 'reopened');
      expect(f.invoice, 'the re-opened bill is still Inclusive: Invoice Value 1,000.00, not 1,120.00').toBeCloseTo(1000, 2);
      expect(f.taxable, 'totals as at save: taxable 892.86').toBeCloseTo(892.86, 2);
      expect(f.gst, 'totals as at save: GST 107.14').toBeCloseTo(107.14, 2);
    });

    await test.step('10. Press Esc (Close) and answer Yes to close the bill without saving', async () => {
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (calcWas && calcWas !== 'Exclusive') {
        await pur.newPurchaseBill(app);
        await app.formSetting(`${CALC} = ${calcWas}`, { note: `put ${CALC} back to ${calcWas}` });
        await pur.leaveBill(app);
      }
      if (saved) {
        const r = await omore.deletePurchaseBill(app, inv);
        expect(r.stillListed, `clean-up: ${inv} deleted`).toBe(false);
      }
      await os.home(app);
    });
  }
});
