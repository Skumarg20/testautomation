// TC_COTH_184: Daily flow 13: deleting a purchase bill removes its stock and supplier balance   (P1)
// Source: test-cases/trades/common_other_e2e.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bill from lib/purchaseSteps.ts (TC_CPUR_061, live 15-Dec-2026); stock from the Item List
// (td.itemStock); supplier balance from the Ledger list (omore.ledgerBalance); delete through the row menu with its
// 'Stock going in negative' / 'Do you want to delete' windows (omore.deletePurchaseBill, FE_OS_041/043 live 14-Dec-2026);
// payable outstanding (omore.outstandingPayable, FE_OS_041); Purchase - Register(All) by the menu search (reports/
// TC_CACC_031/032). The register's month row is opened with Enter to see its bills (not seen live): the same look is
// made BEFORE the delete, so an empty drill-down cannot pass the 'no longer shows' check by itself.
// Company: QA GST Billing General (os.COMPANY, the sheet's company).
// Test data the script makes itself: a NEW registered supplier (QA_Supp_COTH_184_<time>, test GSTIN) and its purchase
// bill QA184_<time> of QA_Item_GST12 Qty 5 x 100 = 560.00 (with 12% GST), nothing sold against it.
// Destructive: saves and deletes a purchase bill (QA company only).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const QTY = 5;
const AMOUNT = QTY * 100 * 1.12;                     // 560.00
/** '560.00 Cr' -> 560 (payable); '' -> 0 */
const cr = (s: string) => (/Dr/i.test(s) ? -os.num(s) : os.num(s));

/** A NEW registered supplier: created from Select Party of a purchase bill left unsaved, then given a test GSTIN. */
async function newRegisteredSupplier(app: App, name: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, name);
  await pur.leaveBill(app);
  await td.ensureSupplierGstin(app, name, '', `AAACQ${String(Date.now()).slice(-4)}R`);
}

/** Purchase - Register(All) -> this month's row -> Enter: is the bill `inv` shown? */
async function registerShows(app: App, inv: string, shot: string): Promise<boolean> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item list (a screen with the side menu)' });
  await app.waitText('Item List');
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Register', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//p[contains(normalize-space(),"Purchase - Register(All)")]', { insideModal: true });
  await app.waitText('Monthly Balance');
  await app.sleep(3);
  const month = new Date().toLocaleString('en-US', { month: 'long' });
  await app.click(`xpath=//div[@role="row"][.//div[@col-id="Month"][normalize-space()="${month}"]]//div[@col-id="Month"]`, { note: `Month ${month}` });
  await app.press('Enter', { note: `Open ${month}: its bills` });
  await app.sleep(4);
  // live 19-Dec-2026 (run 2, register_before screenshot): the month grid lists every bill of the month (14-Dec, 15-Dec ...)
  // and draws only the rows on screen, so today's bill was below the fold and a text look-up missed it. Scroll the grid
  // from top to bottom and collect the text of every row drawn on the way; the bill counts as shown only when one of
  // those rows carries its number (same rule for the 'before' control and the 'after' check).
  const want = inv.slice(0, 16);
  const rowsSeen: string[] = await app.page.evaluate(async () => {
    // run 3 read 0 rows with ag-center-cols-* containers: take every drawn grid row that has cells, and every
    // scrollable element of the page (the grid body is one of them)
    const vp = ([...document.querySelectorAll('*')] as HTMLElement[])
      .filter((e) => e.scrollHeight > e.clientHeight + 20 && /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.getClientRects().length);
    const seen = new Set<string>();
    const grab = () => document.querySelectorAll('[role="row"]')
      .forEach((r) => { if (r.querySelector('[col-id]')) seen.add(((r as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()); });
    grab();
    for (const v of vp) {
      for (let top = 0; top <= v.scrollHeight; top += Math.max(100, v.clientHeight - 40)) {
        v.scrollTop = top; v.dispatchEvent(new Event('scroll'));
        await new Promise((res) => setTimeout(res, 250));
        grab();
      }
    }
    return [...seen];
  });
  const shown = rowsSeen.some((t) => t.includes(want));
  await app.note(`Purchase Register ${month}: ${rowsSeen.length} rows read; bill ${want} ${shown ? 'is' : 'is NOT'} listed`);
  await app.screenshot(shot);
  await os.home(app);
  return shown;
}

test('Daily flow 13: deleting a purchase bill removes its stock and supplier balance → new supplier + purchase QA_Item_GST12 Qty 5 = 560.00 → note stock and balance → Purchase > Bill: Delete → Yes → stock = noted - 5 → balance = noted - 560.00, payable outstanding no longer lists the bill → Purchase Register no longer shows it',
  { tag: ['@TC_COTH_184', '@p1', '@purchase', '@daily-flow'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_184', createsData: true });
  const supplier = os.freshName('QA_Supp_COTH_184');
  const inv = os.freshName('QA184');
  let deleted = false;
  let stock0: number | null = null;
  let bal0 = 0;

  // precondition data: the test purchase bill of 5 qty with no sale against it
  await app.useCompany(os.COMPANY);
  await td.ensureItem(app, ITEM);
  await newRegisteredSupplier(app, supplier);
  await pur.home(app);
  await app.press('Alt+p', { note: 'Alt+P' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await pur.pickParty(app, supplier);
  await pur.billHeader(app, inv);
  await pur.itemLine(app, 0, ITEM, QTY, 0, 100);
  await app.assertVisible(pur.invoiceValue('560.00'), { note: 'Bill amount 560.00 (500 + 12% GST)' });
  const toasts = os.watchToasts(app);
  await pur.savePurchaseBill(app);
  for (let t = 0; t < 20 && !/Purchase Bill saved successfully/i.test(await toasts()); t++) await app.sleep(0.5);
  expect(await toasts(), `test purchase bill ${inv} is saved`).toMatch(/Purchase Bill saved successfully/i);
  await pur.leaveBill(app);
  expect(await registerShows(app, inv, 'TC_COTH_184_register_before'), 'control: the Purchase Register shows the bill before the delete').toBe(true);

  try {
    await test.step('1. Press Alt+I, search the item, note the Stock', async () => {
      stock0 = await td.itemStock(app, ITEM);
      expect(stock0, `stock of ${ITEM} is read`).not.toBeNull();
    });

    await test.step('2. Press Alt+L, search the supplier, note the balance', async () => {
      bal0 = cr(await omore.ledgerBalance(app, supplier));
      expect(bal0, 'the supplier balance includes the test bill').toBeCloseTo(AMOUNT, 2);
    });

    await test.step('3. Open Purchase > Bill (the purchase bill list)', async () => {
      await pur.findBill(app, inv);
      await app.assertVisible(`${pur.billRow(inv)}[.//div[@col-id="totaliteminvoice"][contains(.,"560.00")]]`, { note: 'The test bill, amount 560.00' });
    });

    await test.step("4-5. Select the test bill row and press Delete (or the delete icon); at the 'Do you want to delete this ...' question check the bill amount and click Yes", async () => {
      const r = await omore.deletePurchaseBill(app, inv);
      deleted = !r.stillListed;
      expect(app.log.join('\n'), "the 'Do you want to delete this ...' question was asked").toMatch(/Do you want to delete this/i);
      expect(r.stillListed, 'the bill is gone from the purchase bill list').toBe(false);
    });

    await test.step('6. Press Alt+I, search the item, read Stock', async () => {
      expect(await td.itemStock(app, ITEM), `item stock = noted stock - ${QTY}`).toBe((stock0 as number) - QTY);
    });

    await test.step('7. Press Alt+L, search the supplier, read the balance; press F8 for outstanding', async () => {
      expect(cr(await omore.ledgerBalance(app, supplier)), `supplier balance = noted balance - ${AMOUNT.toFixed(2)}`).toBeCloseTo(bal0 - AMOUNT, 2);
      const os8 = await omore.outstandingPayable(app, supplier, 'TC_COTH_184_payable');
      expect(os8.rows.filter((r) => r.text.includes(inv.slice(0, 16))).length, 'payable outstanding no longer lists the bill').toBe(0);
    });

    await test.step('8. Open the Purchase Register for the bill date and look for the bill', async () => {
      expect(await registerShows(app, inv, 'TC_COTH_184_register_after'), 'Purchase Register no longer shows the bill').toBe(false);
    });
  } finally {
    await app.cleanup(async () => {
      if (!deleted) await pur.deleteBill(app, inv);
      await os.home(app);
    });
  }
});
