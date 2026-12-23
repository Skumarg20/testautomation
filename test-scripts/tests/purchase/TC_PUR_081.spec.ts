// TC_PUR_081: Inclusive purchase: base = amount x 100/(100+slab)   (P2)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bill from lib/purchaseSteps.ts (TC_CPUR_061, live 15-Dec-2026); footer tax rows as pur.taxValue and
// Invoice Value as pur.invoiceValue (TC_COTH_173 passed), read as numbers (the sheet writes 3 decimals, the screen may
// show 2); 'Goods Value' box: same footer layout (not seen live).
// Setting: 'Calculation Type in Purchase' (CR 130, select#ddl3112) has no readable Control Room label in
// backend/config/control_room.json (it is listed as '107'), so it is changed where the sheet's source doc says it also
// lives: the purchase bill's Settings (cog) window (backend/knowledge/purchase.yaml calculationTypeForPurchase), with
// app.formSetting. It is company-wide: read first, put back to the value read in the clean-up.
// Company: QA GST Billing General (os.COMPANY) instead of the sheet's QA GST Computer Hardware (no QA purchase data
// recorded there). Test data the script makes itself: a NEW registered supplier (QA_Supp_PUR_081_<time>, test GSTIN).
// Not destructive: nothing is saved (Esc + Yes); a company setting is changed and put back.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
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

/** New purchase bill (Alt+P) of `supplier` with Invoice No. `inv`, open on line 1. */
async function openBill(app: App, supplier: string, inv: string): Promise<void> {
  await pur.home(app);
  await app.press('Alt+p', { note: 'Alt+P' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await pur.pickParty(app, supplier);
  await app.assertValue('[formcontrolname="ledgerName"]', supplier);
  await pur.billHeader(app, inv);
}

/** Footer numbers: Goods Value, CGST, SGST, Invoice Value. */
async function footer(app: App, tag: string): Promise<{ goods: number; cgst: number; sgst: number; invoice: number }> {
  const box = (label: string) => `xpath=(//div[contains(@class,"bill-value-text")][contains(.,"${label}")]/../following-sibling::div[contains(@class,"bill-value-text")])[1]`;
  const tax = (t: string) => `xpath=(//div[normalize-space()="${t}"]/following-sibling::div[1])[1]`;
  await app.screenshot(`TC_PUR_081_${tag}`);
  const f = {
    goods: os.num(await app.readValue(box('Goods Value'), `goods_${tag}`, { note: 'Goods Value / taxable' })),
    cgst: os.num(await app.readValue(tax('CGST'), `cgst_${tag}`, { note: 'CGST' })),
    sgst: os.num(await app.readValue(tax('SGST'), `sgst_${tag}`, { note: 'SGST' })),
    invoice: os.num(await app.readValue(box('Invoice Value'), `inv_${tag}`, { note: 'Invoice Value' })),
  };
  await app.note(`Footer ${tag}: ${JSON.stringify(f)}`);
  return f;
}

test('Inclusive purchase: base = amount x 100/(100+slab) → Calculation Type in Purchase = Inclusive → QA_Item_GST12 Qty 1, Rate 112: taxable 100, CGST 6 + SGST 6, Invoice 112 → Qty 3: taxable 300, CGST 18 + SGST 18, Invoice 336 → back to Exclusive: Qty 1 gives taxable 112, Invoice 125.44 → nothing saved',
  { tag: ['@TC_PUR_081', '@p2', '@purchase', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_081', createsData: true });
  const supplier = os.freshName('QA_Supp_PUR_081');
  const inv = os.freshName('QA081');
  let calcWas = '';

  try {
    await test.step('1. Log in, open QA GST Computer Hardware, open Control Room and set Calculation Type in Purchase = Inclusive; save the Control Room (F10)', async () => {
      await app.useCompany(os.COMPANY);   // see the company note at the top
      await td.ensureItem(app, ITEM);
      await newRegisteredSupplier(app, supplier);
      // the setting is changed from the bill's Settings window (see the header): a bill is opened for it and left
      await openBill(app, supplier, `${inv}S`.slice(0, 16));
      calcWas = await screenSetting(app, CALC);
      await app.formSetting(`${CALC} = Inclusive`);
      await pur.leaveBill(app);
    });

    await test.step('2. Press Alt+P (or Purchase > Bill > Create/F2): a new purchase bill opens with the "Select Party" window', async () => {
      await pur.home(app);
      await app.press('Alt+p', { note: 'Alt+P' });
      await app.waitText('Select Party');
      await app.sleep(2);
    });

    await test.step('3-4. In Select Party pick QA_Supplier and press Enter; in "How would you like to create your purchase bill?" click "Start Manual Entry"', async () => {
      await pur.pickParty(app, supplier);
      await app.assertValue('[formcontrolname="ledgerName"]', supplier);
    });

    await test.step('5. Invoice No. QA-081-1, Enter; Enter for Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
    });

    await test.step('6. Line 1: Product QA_Item_GST12, Qty 1, Rate 112, Enter', async () => {
      await pur.itemLine(app, 0, ITEM, 1, 0, 112);
    });

    await test.step('7. Read Goods Value / taxable, Tax Info (CGST, SGST) and Invoice Value', async () => {
      const f = await footer(app, 'qty1');
      expect(f.goods, 'taxable = 112 x 100 / 112 = 100.000').toBeCloseTo(100, 3);
      expect(f.cgst, 'CGST Input 6.000').toBeCloseTo(6, 3);
      expect(f.sgst, 'SGST Input 6.000').toBeCloseTo(6, 3);
      expect(f.invoice, 'Invoice Value 112.000 (tax is NOT added on top)').toBeCloseTo(112, 3);
    });

    await test.step('8. Change Qty to 3 and read the same fields again', async () => {
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
      await app.sleep(1);
      await pur.cellAt(app, 0, 'quantity', 3);
      const f = await footer(app, 'qty3');
      expect(f.goods, 'taxable 300.000').toBeCloseTo(300, 3);
      expect(f.cgst, 'CGST 18.000').toBeCloseTo(18, 3);
      expect(f.sgst, 'SGST 18.000').toBeCloseTo(18, 3);
      expect(f.invoice, 'Invoice Value 336.000').toBeCloseTo(336, 3);
    });

    await test.step('9. Press Esc, answer Yes (no save); set Calculation Type in Purchase back to Exclusive', async () => {
      await pur.leaveBill(app);
      await openBill(app, supplier, `${inv}E`.slice(0, 16));
      await app.formSetting(`${CALC} = Exclusive`);
      // expected 3 (the proof that the setting changed the mode): the same Qty 1 line with Exclusive
      await pur.itemLine(app, 0, ITEM, 1, 0, 112);
      const f = await footer(app, 'exclusive');
      expect(f.goods, 'Exclusive: taxable 112.00').toBeCloseTo(112, 2);
      expect(f.invoice, 'Exclusive: Invoice Value 125.44').toBeCloseTo(125.44, 2);
      await pur.leaveBill(app);
    });

    await test.step('Expected: nothing is saved', async () => {
      await pur.purchaseBillList(app);
      await app.fill('#SearchBox >> visible=true', supplier, { optional: true, note: `Search ${supplier}` });
      await app.sleep(2.5);
      expect(await app.page.locator(`xpath=//div[@role="row"][.//div[@col-id="tmp_LedgerName"][normalize-space()="${supplier}"]]`).count(), 'no bill of the supplier is saved').toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      // the company-wide setting goes back to the value read before the case (Exclusive by default)
      // (a passed run already set Exclusive in step 9: only another starting value, or a failed run, needs it here)
      if (calcWas && (app.failed || calcWas !== 'Exclusive')) {
        await pur.leaveBill(app);
        await openBill(app, supplier, `${inv}R`.slice(0, 16));
        await app.formSetting(`${CALC} = ${calcWas}`, { note: `put ${CALC} back to ${calcWas}` });
        await pur.leaveBill(app);
      }
      await os.home(app);
    });
  }
});
