// TC_CPUR_033: 'Pick Rate, Discount, Deal in Purchase' = Party last fills rate and discount from the supplier's last bill   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. New spec (the case had no script).
// Selectors: purchase bill / item line cells (#txt-<col>-<row>, col-ids salePurchaseRate / discount1) from
// lib/purchaseSteps.ts (TC_CPUR_061, live 15-Dec-2026); the bill's Settings (cog) 'Pick Rate, Discount, Deal in Purchase'
// (backend/knowledge/purchase.yaml pickRateAndDiscount, options Last / Party last / Default / No) through app.formSetting.
// The cog setting is the company's CR 183: the value read first is put back in the clean-up (the sheet's step 9 sets
// Party last).
// Company: QA GST Billing General (os.COMPANY: the purchase company of the live specs; the sheet allows any QA trade).
// Test data the script makes itself: two NEW suppliers A (QA_SuppA_CPUR_033_<time>) and B (QA_SuppB_CPUR_033_<time>)
// and the earlier purchases of QA_Item_GST12 - A at Rate 95, Disc 2%, then B at Rate 98 (Invoice Nos. QA033A/B_<time>).
// Destructive: saves the two earlier purchases (deleted at the end); the case's own bill is closed unsaved.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const LABEL = 'Pick Rate, Discount, Deal in Purchase';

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

/** An earlier purchase: `supplier` (created when missing), ITEM Qty 1 at `rate`, Disc 1 `disc` %; saved. */
async function earlierPurchase(app: App, supplier: string, inv: string, rate: number, disc: number): Promise<boolean> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, supplier);
  await pur.billHeader(app, inv);
  await pur.pickItemAt(app, 0, ITEM);
  await app.press('Enter', { target: '#txt-batchLinkID-0', optional: true });
  await pur.cellAt(app, 0, 'quantity', 1);
  await pur.cellAt(app, 0, 'free', 0);
  await pur.cellAt(app, 0, 'salePurchaseRate', rate);
  await app.click('#dontStore', { optional: true, insideModal: true });
  await pur.cellAt(app, 0, 'discount1', disc);
  const t = os.watchToasts(app);
  await pur.savePurchaseBill(app);
  for (let i = 0; i < 20 && !/Purchase Bill saved successfully/i.test(await t()); i++) await app.sleep(0.5);
  const ok = /Purchase Bill saved successfully/i.test(await t());
  expect(ok, `earlier purchase ${inv} (${supplier}, Rate ${rate}, Disc ${disc}%) is saved`).toBe(true);
  await pur.leaveBill(app);
  return ok;
}

/** A cell of line `row` as shown (its input's value while edited, else the cell text) as a number. */
async function cellNum(app: App, row: number, col: string): Promise<number> {
  const input = app.page.locator(`#txt-${col}-${row}`);
  const v = (await input.isVisible().catch(() => false))
    ? await input.inputValue().catch(() => '')
    : await app.page.locator(`xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`).innerText().catch(() => '');
  return os.num(v);
}

/** Line `row`: the item, Qty 1, Enter; returns the Rate and Disc the bill filled in; then the line is committed. */
async function addLine(app: App, row: number): Promise<{ rate: number; disc: number }> {
  await pur.pickItemAt(app, row, ITEM);
  await app.press('Enter', { target: `#txt-batchLinkID-${row}`, optional: true });
  await pur.cellAt(app, row, 'quantity', 1);
  const got = { rate: await cellNum(app, row, 'salePurchaseRate'), disc: await cellNum(app, row, 'discount1') };
  await app.note(`Line ${row + 1}: Rate ${got.rate}, Disc ${got.disc}`);
  await app.press('Enter', { target: `#txt-free-${row}`, optional: true });
  await app.press('Enter', { target: `#txt-salePurchaseRate-${row}`, optional: true });
  await app.click('#dontStore', { optional: true, insideModal: true });
  await app.press('Enter', { target: `#txt-discount1-${row}`, optional: true });
  await app.sleep(1.5);
  return got;
}

test("'Pick Rate, Discount, Deal in Purchase' = Party last fills rate and discount from the supplier's last bill → A bought at 95 / 2%, then B at 98 → bill of A: Party last gives Rate 95, Disc 2% → Last gives Rate 98 → No gives no pre-filled rate / discount → nothing saved",
  { tag: ['@TC_CPUR_033', '@p2', '@purchase', '@rates'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_033', createsData: true });
  const supA = os.freshName('QA_SuppA_CPUR_033');
  const supB = os.freshName('QA_SuppB_CPUR_033');
  const invA = os.freshName('QA033A');
  const invB = os.freshName('QA033B');
  const inv = os.freshName('QA033C');
  let original = '';
  const saved: string[] = [];

  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);   // see the company note at the top
      await td.ensureItem(app, ITEM);
      // precondition: A bought the item at Rate 95, Disc 2%; afterwards B bought it at Rate 98
      if (await earlierPurchase(app, supA, invA, 95, 2)) saved.push(invA);
      if (await earlierPurchase(app, supB, invB, 98, 0)) saved.push(invB);
    });

    await test.step("2. Open Purchase > Bill and click Create (F2), or press Alt+P: a new Purchase Bill opens with the 'Select Party' window", async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step("3. In Select Party pick QA_Supplier_Reg and press Enter (if 'How would you like to create your purchase bill?' appears, click 'Start Manual Entry'; close any pending order / challan window with Esc)", async () => {
      await pur.pickParty(app, supA);              // supplier A of this run
      await pur.closePendingWindow(app);
    });

    await test.step('4. Invoice No.: type QA-CPUR-033 and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
      // precondition: the setting = Party last (read first, put back in the clean-up)
      original = await screenSetting(app, LABEL);
      if (original && original !== 'Party last') await app.formSetting(`${LABEL} = Party last`);
    });

    let line1 = { rate: 0, disc: 0 };
    await test.step('5. Line 1: pick QA_Item_GST12, Qty 1, Enter', async () => {
      line1 = await addLine(app, 0);
    });

    await test.step('6. Read the Rate and Disc cells', async () => {
      expect(line1.rate, "Party last: Rate 95 from supplier A's last purchase").toBe(95);
      expect(line1.disc, "Party last: Disc 2% from supplier A's last purchase").toBe(2);
    });

    await test.step("7. Click the Settings (cog) icon in the purchase bill window: the 'Purchase Bill Setting' window opens; set 'Pick Rate, Discount, Deal in Purchase' = Last, Esc; add the item again on line 2 and read Rate", async () => {
      await app.formSetting(`${LABEL} = Last`);
      await app.press('Escape', { optional: true, ifText: LABEL });
      await app.sleep(1.5);
      const l2 = await addLine(app, 1);
      expect(l2.rate, 'Last: Rate 98 (latest purchase from any supplier)').toBe(98);
    });

    await test.step('8. Set it = No, Esc; add the item on line 3 and read Rate', async () => {
      await app.formSetting(`${LABEL} = No`);
      await app.press('Escape', { optional: true, ifText: LABEL });
      await app.sleep(1.5);
      const l3 = await addLine(app, 2);
      expect([95, 98], 'No: the rate is not pre-filled from earlier bills').not.toContain(l3.rate);
      expect(l3.disc, 'No: the discount is not pre-filled from earlier bills').not.toBe(2);
    });

    await test.step('9. Set it back to Party last', async () => {
      await app.formSetting(`${LABEL} = Party last`);
      await app.press('Escape', { optional: true, ifText: LABEL });
      await app.sleep(1.5);
    });
  } finally {
    await test.step('10. Press Esc (Close) and answer Yes to close the bill without saving', async () => {
      await app.cleanup(async () => {
        // a passed run ends on Party last (step 9): another starting value, or a failed run, is put back here
        if (original && (app.failed || original !== 'Party last')) {
          await app.formSetting(`${LABEL} = ${original}`, { note: `put the setting back to ${original}` });
        }
        await pur.leaveBill(app);
      });
      if (!app.failed) {
        await pur.purchaseBillList(app);
        await app.fill('#SearchBox >> visible=true', inv, { optional: true, note: `Search ${inv}` });
        await app.sleep(2.5);
        expect(await app.page.locator(pur.billRow(inv)).count(), 'nothing is saved').toBe(0);
      }
      await app.cleanup(async () => {
        for (const no of saved) await omore.deletePurchaseBill(app, no);
        await os.home(app);
      });
    });
  }
});
