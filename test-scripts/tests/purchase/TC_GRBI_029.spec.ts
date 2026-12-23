// TC_GRBI_029: Discount Info shows row values on a filled row and bill totals on a blank row   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) read no Discount Info value of the blank row.
// Flow as seen live: TC_GRBI_030 (passed 18-Nov-2026, QA GST Grocery): Alt+P -> Select Party -> QA_Supplier_Reg -> Start Manual
// Entry -> Invoice No. Enter, Enter -> Product cell -> M.R.P -> Qty -> Free -> Rate -> Disc % -> 'M.R.P Details' (Enter).
// Panel labels from TC_GRBI_012 (passed): Discount Info, Total Item Disc., Item Disc. 1, Item Disc. 2, Scheme Disc. %.
// Expected values are computed from the bill: 10 x 100 x 1% = 10.00; 10 x 100 x 2% = 20.00; together 30.00.
// The script sets no scheme; the blank row's scheme total is asserted to equal row 1 + row 2 scheme values.
// Test data the script makes itself: a NEW Invoice No. per run (QA-G29_<ddHHmmss>); supplier created when missing.
// TODO live: a panel value is read from the element next to its label.
// Not destructive: the bill is closed without saving.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const CO = 'QA GST Grocery';
const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';
const QTY = 10;
const RATE = 100;
const DISCS = [1, 2];
const discOf = (pct: number) => QTY * RATE * pct / 100;     // 10.00, 20.00

/** Number cell `col` of line `row` (#txt-<col>-<row>): select all, type the keys, Enter. */
async function cell(app: App, row: number, col: string, value: string | number): Promise<void> {
  const box = `#txt-${col}-${row}`;
  await app.press('Control+a', { target: box });
  for (const ch of String(value)) await app.press(ch, { target: box, note: `${col} = ${value}` });
  await app.press('Enter', { target: box });
  await app.sleep(1.2);
}

async function itemLine(app: App, row: number, disc: number): Promise<void> {
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="itemLinkID"])[1]`, { note: `Product cell of line ${row + 1}` });
  for (const ch of ITEM) await app.press(ch, { note: `Product: type ${ITEM}` });
  await app.sleep(2);
  await app.assertVisible(`xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="${ITEM}"]`, { note: `${ITEM} in the item list` });
  await app.press('Enter', { note: `Take ${ITEM}` });
  await app.sleep(2);
  await app.press('Enter', { note: 'M.R.P: as offered' });
  await app.sleep(1.2);
  await cell(app, row, 'quantity', QTY);
  await app.press('Enter', { target: `#txt-free-${row}`, note: 'Free: Enter' });
  await app.sleep(1);
  await cell(app, row, 'salePurchaseRate', RATE);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await cell(app, row, 'discount1', disc);
  await app.waitText('M.R.P Details', { note: "'M.R.P Details' window" });
  await app.sleep(1.5);
  for (let i = 0; i < 4; i++) await app.press('Enter', { optional: true, ifText: 'M.R.P Details', note: 'M.R.P Details: Enter (accept)' });
  await app.sleep(1.5);
}

/** A number of the Discount Info panel, by its label ('Total Item Disc.', 'Scheme Disc.'). */
async function panel(app: App, label: string): Promise<number> {
  const t = await app.page.evaluate((lab) => {
    const norm = (s: string) => s.replace(/\s+/g, ' ').trim().replace(/\s*:$/, '').toLowerCase();
    const el = [...document.querySelectorAll('body *')].find((e) => e.children.length === 0 && (e as HTMLElement).getClientRects().length
      && norm((e as HTMLElement).innerText || '').startsWith(lab.toLowerCase())) as HTMLElement | undefined;
    if (!el) return '';
    const own = (el.innerText || '').replace(/^[^:\d-]*:?/, '');
    if (/\d/.test(own)) return own;
    const next = el.nextElementSibling as HTMLElement | null;
    const box = next?.querySelector('input') as HTMLInputElement | null;
    return box ? box.value : (next?.innerText || '');
  }, label).catch(() => '');
  await app.note(`Discount Info: ${label} = "${t}"`);
  return os.num(t);
}

/** Click line `row` (Product cell) and read Total Item Disc. and Scheme Disc. */
async function infoOf(app: App, row: number): Promise<{ item: number; scheme: number }> {
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="DisplayAmount"])[1]`, { note: `Click row ${row + 1}` });
  await app.sleep(1.5);
  return { item: await panel(app, 'Total Item Disc'), scheme: await panel(app, 'Scheme Disc') };
}

test('Discount Info shows row values on a filled row and bill totals on a blank row',
  { tag: ['@TC_GRBI_029', '@p3', '@purchase', '@grocery', '@discount'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_029', createsData: false });
  const rows: { item: number; scheme: number }[] = [];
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

    await test.step('3. Invoice No. QA-G29, Enter, Enter', async () => {
      await app.fill('input[id^="txtentryNo"]', os.freshName('QA-G29'), { note: 'Invoice No. (QA-G29 + run time)' });
      await app.press('Enter', { target: 'input[id^="txtentryNo"]' });
      await app.sleep(1.5);
      await app.press('Enter', { note: 'Invoice Date: today' });
      await app.sleep(2);
    });

    await test.step('4. Row 1: QA_Item_GST12, Qty 10, Rate 100, Disc % 1 (= 10.00), Enter; accept M.R.P Details', async () => {
      await itemLine(app, 0, DISCS[0]);
    });

    await test.step('5. Row 2: QA_Item_GST12, Qty 10, Rate 100, Disc % 2 (= 20.00) (plus scheme if one is set), Enter; accept M.R.P Details', async () => {
      await itemLine(app, 1, DISCS[1]);
    });

    await test.step('6. Click row 1: read Discount Info (Total Item Disc., Scheme Disc.)', async () => {
      rows[0] = await infoOf(app, 0);
      if (!app.failed) expect(rows[0].item, `Row 1: Total Item Disc. ${discOf(DISCS[0]).toFixed(2)}`).toBe(discOf(DISCS[0]));
    });

    await test.step('7. Click row 2: read Discount Info', async () => {
      rows[1] = await infoOf(app, 1);
      if (!app.failed) expect(rows[1].item, `Row 2: Total Item Disc. ${discOf(DISCS[1]).toFixed(2)}`).toBe(discOf(DISCS[1]));
    });

    await test.step('8. Click the blank row 3: read Discount Info', async () => {
      await app.click('xpath=(//div[@row-index="2"]//div[@col-id="itemLinkID"])[1]', { note: 'Click the blank row 3' });
      await app.sleep(1.5);
      const item = await panel(app, 'Total Item Disc');
      const scheme = await panel(app, 'Scheme Disc');
      if (app.failed) return;
      expect(item, `Blank row: Total Item Disc. ${(discOf(DISCS[0]) + discOf(DISCS[1])).toFixed(2)}`).toBe(discOf(DISCS[0]) + discOf(DISCS[1]));
      expect(scheme, 'Blank row: the total scheme discount (row 1 + row 2 scheme values)').toBeCloseTo(rows[0].scheme + rows[1].scheme, 2);
    });

    await test.step('9. Close with Esc + Yes', async () => {
      for (let i = 0; i < 2; i++) {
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
