// TC_GRBI_031: M.R.P Details margins recalculate: Pur. Rate 78, M.R.P 100 gives MRP v/s Purchase% 28.21   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 on the old AI script's selectors (#txtmrp, #txtratea, never run); the margins are now computed from
// the rate the script types instead of written in.
// Flow as seen live: TC_GRBI_030 (passed 18-Nov-2026, QA GST Grocery, same item, Rate 78): the 'M.R.P Details' window opens
// on Enter after Disc %, with 'M.R.P Purchase Details' (Pur. Rate / Cost 78.00) and 'M.R.P Sale Details' (M.R.P, Sale Rate
// #txtratea, Cost with Deal / Cost w/o Deal, Sale Margin%, Sale/Pur. margin%, MRP v/s Purchase%, Rate-A%).
// Expected: (100 - 78) / 78 x 100 = 28.21; Sale Rate 0 -> Sale Margin% -100.00; (90 - 78) / 78 x 100 = 15.38.
// Test data the script makes itself: a NEW Invoice No. per run (QA-G31_<ddHHmmss>); supplier created when missing.
// Not destructive: the bill is closed without saving.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const CO = 'QA GST Grocery';
const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';
const PUR = 78;
const MRP = 100;
const SALE = 90;
const WIN = 'ngb-modal-window:visible:has-text("M.R.P Details")';
const pct = (a: number, b: number) => ((a - b) / b * 100).toFixed(2);

/** Number cell `col` of line 1 (#txt-<col>-0): select all, type the keys, Enter. */
async function cell(app: App, col: string, value: string | number): Promise<void> {
  const box = `#txt-${col}-0`;
  await app.press('Control+a', { target: box });
  for (const ch of String(value)) await app.press(ch, { target: box, note: `${col} = ${value}` });
  await app.press('Enter', { target: box });
  await app.sleep(1.2);
}

/** A box of the M.R.P Details window: select all, type, Tab. */
async function winBox(app: App, box: string, value: number | string): Promise<void> {
  await app.click(`${WIN} >> ${box}`, { insideModal: true, note: box });
  await app.press('Control+a', { target: box });
  for (const ch of String(value)) await app.press(ch, { target: box, note: `${box} = ${value}` });
  await app.press('Tab', { target: box });
  await app.sleep(1.5);
}

const winText = async (app: App) => ((await app.page.locator(WIN).last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ');

test('M.R.P Details margins recalculate: Pur. Rate 78, M.R.P 100 gives MRP v/s Purchase% 28.21',
  { tag: ['@TC_GRBI_031', '@p2', '@purchase', '@grocery', '@mrp'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_031', createsData: false });
  await app.useCompany(CO);

  try {
    await test.step("1-2. Press Alt+P (or Purchase > Bill > Create): the 'Select Party' window opens; pick QA_Supplier_Reg and press Enter; if 'How would you like to create your purchase bill?' appears click 'Start Manual Entry'", async () => {
      await os.home(app);
      await app.press('Alt+p', { note: 'New Purchase Bill (Alt+P)' });
      await app.waitText('Select Party');
      await app.sleep(1.5);
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party ${SUPPLIER}` });
    });

    await test.step('3. Invoice No. QA-G31, Enter, Enter', async () => {
      await app.fill('input[id^="txtentryNo"]', os.freshName('QA-G31'), { note: 'Invoice No. (QA-G31 + run time)' });
      await app.press('Enter', { target: 'input[id^="txtentryNo"]' });
      await app.sleep(1.5);
      await app.press('Enter', { note: 'Invoice Date: today' });
      await app.sleep(2);
    });

    await test.step("4. Product QA_Item_GST12, Enter; M.R.P Enter; Qty 10; Free Enter; Rate 78; Disc % Enter: the 'M.R.P Details' window opens", async () => {
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell' });
      for (const ch of ITEM) await app.press(ch, { note: `Product: type ${ITEM}` });
      await app.sleep(2);
      await app.assertVisible(`xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="${ITEM}"]`, { note: `${ITEM} in the item list` });
      await app.press('Enter', { note: `Take ${ITEM}` });
      await app.sleep(2);
      await app.press('Enter', { note: 'M.R.P: as offered' });
      await app.sleep(1.2);
      await cell(app, 'quantity', 10);
      await app.press('Enter', { target: '#txt-free-0', note: 'Free: Enter' });
      await app.sleep(1);
      await cell(app, 'salePurchaseRate', PUR);
      await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
      await app.press('Enter', { note: 'Disc %: Enter' });
      await app.waitText('M.R.P Details', { note: "'M.R.P Details' window" });
      await app.sleep(1.5);
      const t = await winText(app);
      if (!app.failed) expect((t.match(new RegExp(`${PUR}\\.00`, 'g')) ?? []).length, `Pur. Rate and Cost = ${PUR}.00`).toBeGreaterThanOrEqual(2);
    });

    await test.step("5. In 'M.R.P Sale Details' type M.R.P 100.00 and keep Sale Rate 0.00; press Tab", async () => {
      await winBox(app, '#txtmrp', MRP.toFixed(2));
      await winBox(app, '#txtratea', '0.00');
    });

    await test.step('6. Read Sale Margin% and MRP v/s Purchase%', async () => {
      await app.screenshot('TC_GRBI_031_mrp100');
      const t = await winText(app);
      await app.note(`M.R.P Details: ${t.slice(0, 600)}`);
      if (app.failed) return;
      expect.soft(t, 'Sale Rate 0: Sale Margin% = -100.00').toContain('-100.00');
      expect.soft(t, `MRP v/s Purchase% = (${MRP}-${PUR})/${PUR} x 100 = ${pct(MRP, PUR)}`).toContain(pct(MRP, PUR));
      expect(test.info().errors, 'margins with Sale Rate 0').toHaveLength(0);
    });

    await test.step('7. Type Sale Rate 90.00; Tab', async () => {
      await winBox(app, '#txtratea', SALE.toFixed(2));
    });

    await test.step('8. Read Sale Margin% and Sale/Pur. margin%', async () => {
      await app.screenshot('TC_GRBI_031_sale90');
      const t = await winText(app);
      await app.note(`M.R.P Details: ${t.slice(0, 600)}`);
      if (!app.failed) expect(t, `Sale Rate 90: Sale/Pur. margin% = (${SALE}-${PUR})/${PUR} x 100 = ${pct(SALE, PUR)} (margins recalculated)`).toContain(pct(SALE, PUR));
    });

    await test.step('9. Esc out of the window; close the bill with Esc + Yes', async () => {
      for (let i = 0; i < 3; i++) {
        await app.press('Escape', { optional: true, note: 'Esc' });
        await app.sleep(1);
        await app.click('#btnYes', { optional: true, insideModal: true, note: 'leave without saving: Yes' });
        await app.sleep(1.5);
      }
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
