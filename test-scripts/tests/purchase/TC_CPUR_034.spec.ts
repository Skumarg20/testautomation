// TC_CPUR_034: Last Deal shows the supplier's previous purchase details of the item   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bill / item line from lib/purchaseSteps.ts (TC_CPUR_061, live 15-Dec-2026); Last Deal button
// #lastDeal (sheet; backend/knowledge/purchase.yaml); the bill's Settings (cog) 'Last deal in Purchase' with the options
// ItemWise / Batchwise (backend/knowledge/purchase.yaml lastDealInPurchase, CR 228) through app.formSetting. The Last
// Deal details are read from the window that opens (not seen live).
// The cog setting is a company setting: the value read first is put back in the clean-up.
// Company: QA GST Billing General (os.COMPANY: the purchase company of the live specs; the sheet allows any QA trade).
// Test data the script makes itself: a NEW supplier (QA_Supp_CPUR_034_<time>) and two earlier purchases of QA_Item_GST12
// from it: Qty 3 at Rate 90, Disc 1%, then Qty 4 at Rate 95, Disc 2% (the last deal) - Invoice Nos. QA034A/B_<time>.
// Destructive: saves the two earlier purchases (deleted at the end); the case's own bill is closed unsaved.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import { render } from '../../lib/render';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const LABEL = 'Last deal in Purchase';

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

/** An earlier purchase of ITEM from `supplier` (created when missing): Qty, Rate, Disc 1 %; saved. */
async function earlierPurchase(app: App, supplier: string, inv: string, qty: number, rate: number, disc: number): Promise<boolean> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, supplier);
  await pur.billHeader(app, inv);
  await pur.pickItemAt(app, 0, ITEM);
  await app.press('Enter', { target: '#txt-batchLinkID-0', optional: true });
  await pur.cellAt(app, 0, 'quantity', qty);
  await pur.cellAt(app, 0, 'free', 0);
  await pur.cellAt(app, 0, 'salePurchaseRate', rate);
  await app.click('#dontStore', { optional: true, insideModal: true });
  await pur.cellAt(app, 0, 'discount1', disc);
  const t = os.watchToasts(app);
  await pur.savePurchaseBill(app);
  for (let i = 0; i < 20 && !/Purchase Bill saved successfully/i.test(await t()); i++) await app.sleep(0.5);
  const ok = /Purchase Bill saved successfully/i.test(await t());
  expect(ok, `earlier purchase ${inv} (Qty ${qty}, Rate ${rate}, Disc ${disc}%) is saved`).toBe(true);
  await pur.leaveBill(app);
  return ok;
}

/** Click Last Deal (#lastDeal) and return the text of the window that opens; the window is closed again. */
async function lastDeal(app: App, shot: string): Promise<string> {
  await app.click('#lastDeal', { note: 'Last Deal' });
  await app.waitText('Last Deal');
  await app.sleep(2.5);
  const w = app.page.locator('ngb-modal-window:visible');
  const text = ((await w.count()) ? await w.last().innerText().catch(() => '') : '').replace(/\s+/g, ' ').trim();
  await app.note(`Last Deal: ${text || '(no window)'}`);
  await app.screenshot(shot);
  await app.press('Escape', { optional: true, note: 'Close Last Deal' });
  await app.sleep(1.5);
  return text;
}

test("Last Deal shows the supplier's previous purchase details of the item → two earlier purchases of the supplier (3 x 90 / 1%, then 4 x 95 / 2%) → bill: Last deal in Purchase = Item Wise → QA_Item_GST12 → Last Deal: last bill date (today), Qty 4, Rate 95, Disc 2 → Batch Wise: the deal per batch → nothing saved",
  { tag: ['@TC_CPUR_034', '@p2', '@purchase', '@last-deal'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_034', createsData: true });
  const supplier = os.freshName('QA_Supp_CPUR_034');
  const invA = os.freshName('QA034A');
  const invB = os.freshName('QA034B');
  const inv = os.freshName('QA034C');
  const today = String(render('{today}', app.vars));
  let original = '';
  const saved: string[] = [];

  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);   // see the company note at the top
      await td.ensureItem(app, ITEM);
      // precondition: two earlier purchases of the item from the supplier (different rates)
      if (await earlierPurchase(app, supplier, invA, 3, 90, 1)) saved.push(invA);
      if (await earlierPurchase(app, supplier, invB, 4, 95, 2)) saved.push(invB);
    });

    await test.step("2. Open Purchase > Bill and click Create (F2), or press Alt+P: a new Purchase Bill opens with the 'Select Party' window", async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step("3. In Select Party pick QA_Supplier_Reg and press Enter (if 'How would you like to create your purchase bill?' appears, click 'Start Manual Entry'; close any pending order / challan window with Esc)", async () => {
      await pur.pickParty(app, supplier);
      await pur.closePendingWindow(app);
    });

    await test.step('4. Invoice No.: type QA-CPUR-034 and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
    });

    await test.step("5. Click the Settings (cog) icon in the purchase bill window: the 'Purchase Bill Setting' window opens", async () => {
      original = await screenSetting(app, LABEL);
    });

    await test.step("6. Set 'Last Deal in Purchase' = Item Wise and press Esc", async () => {
      await app.formSetting(`${LABEL} = ItemWise`);
      await app.press('Escape', { optional: true, ifText: LABEL });
      await app.sleep(1.5);
    });

    await test.step('7. Line 1: pick QA_Item_GST12', async () => {
      await pur.pickItemAt(app, 0, ITEM);
    });

    await test.step('8. Click the Last Deal button (#lastDeal) and read the details', async () => {
      const text = await lastDeal(app, 'TC_CPUR_034_itemwise');
      expect(text, "Last deal shows the supplier's last bill date (today)").toContain(today);
      expect(text, 'quantity purchased 4').toMatch(/(^|\D)4(\.0+)?(\D|$)/);
      expect(text, 'rate 95').toMatch(/95(\.0+)?/);
      expect(text, 'discount 2').toMatch(/(^|\D)2(\.0+)?(\D|$)/);
    });

    await test.step("9. Set 'Last Deal in Purchase' = Batch Wise (Esc) and look at Last Deal again", async () => {
      await app.formSetting(`${LABEL} = Batchwise`);
      await app.press('Escape', { optional: true, ifText: LABEL });
      await app.sleep(1.5);
      const text = await lastDeal(app, 'TC_CPUR_034_batchwise');
      expect(text, 'Batch Wise shows the deal per batch').toMatch(/Batch/i);
    });
  } finally {
    await test.step('10. Press Esc (Close) and answer Yes to close the bill without saving', async () => {
      await app.cleanup(async () => {
        if (original && (app.failed || original !== 'Batchwise')) {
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
