// TC_CPUR_040: Item discount on top of a scheme discount follows scheme -> discount order   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (no script existed for this case).
// Company: the sheet names QA Billing General ("any QA trade company works the same way"); the company with GST is used
// for every purchase case of this chunk: QA GST Billing General (os.COMPANY; QA Billing General carries no GST,
// TC_CPUR_048 live note). No GST value is asserted here except the Invoice Value derived from the 12% item.
// Test data the script makes itself: a fresh Invoice No. per run (P040-<time>); supplier QA_Supplier_Reg / item
// QA_Item_GST12 created when missing and the supplier made a registered dealer (testData).
// Preconditions made by the script: 'Item Discount' ticked in the bill's settings (Ask Bill Discount & Item Discount on
// Billing > Configure), put back in the finally block. The sheet's "Scheme 10%" is typed on the line (step 5); the item
// master scheme is not changed.
// Screen facts NOT recorded live (TODO live): the Scheme column of the purchase grid (found by its header text /Sch/),
// the 'Discount Info' panel (read as text), the Configure window's 'Item Discount' check box.
// Item discount column: #txt-discount1-<row> (purchaseSteps.itemLine, passed).
// Destructive: no (the bill is closed without saving).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';
const ROW = 'Ask Bill Discount & Item Discount on Billing';
const CFG = '(//ngb-modal-window)[last()]';
const tick = (label: string) => `${CFG}//*[normalize-space(text())="${label}"]/ancestor::*[.//input[@type="checkbox"]][1]//input[@type="checkbox"]`;

async function registeredSupplier(app: App): Promise<void> {
  await td.ensureItem(app, ITEM);
  await pur.openLedgerList(app, SUPPLIER);
  const there = await app.page.locator(`xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${SUPPLIER}"]]`).count();
  if (!there) {
    await pur.newPurchaseBill(app);
    await td.pickOrCreateSupplier(app, SUPPLIER);
    await pur.leaveBill(app);
  }
  await td.ensureSupplierGstin(app, SUPPLIER);
}

/** Settings cog -> Configure on ROW -> `label` ticked (`on`) or not -> Save -> Esc. Returns the tick it had before. */
async function setTick(app: App, label: string, on: boolean): Promise<boolean> {
  await app.click('#aControlRoomSetting', { note: 'Settings (cog) icon' });
  await app.waitText('Purchase Bill Setting');
  await app.sleep(1.5);
  await app.click(`xpath=//*[normalize-space(text())="${ROW}"]/following::button[normalize-space()="Configure"][1]`, { note: `${ROW}: Configure` });
  await app.sleep(1.5);
  const box = app.page.locator(`xpath=${tick(label)}`).first();
  await box.waitFor({ state: 'attached', timeout: 8000 });
  const was = await box.isChecked();
  if (was !== on) await app.click(`xpath=(${tick(label)}/ancestor::label[1] | ${tick(label)})[1]`, { insideModal: true, note: `${on ? 'Tick' : 'Untick'} ${label}` });
  expect(await box.isChecked(), `${label} is ${on ? 'ticked' : 'unticked'}`).toBe(on);
  await app.click(`xpath=${CFG}//button[contains(normalize-space(),"Save")]`, { insideModal: true, note: 'Save' });
  await app.sleep(3);
  await app.press('Escape', { optional: true, ifText: 'Purchase Bill Setting', note: 'Esc' });
  await app.sleep(3);
  return was;
}

/** col-id of the grid column whose header text matches `re` ('' when there is none). */
async function colIdOf(app: App, re: RegExp): Promise<string> {
  const heads = await app.page.evaluate(() => ([...document.querySelectorAll('.ag-header-cell')] as HTMLElement[])
    .filter((h) => !h.closest('ngb-modal-window') && h.getClientRects().length)
    .map((h) => [h.getAttribute('col-id') || '', (h.innerText || '').replace(/\s+/g, ' ').trim()] as [string, string]));
  await app.note(`Grid columns: ${heads.map(([c, t]) => `${c}=${t}`).join(', ')}`);
  return heads.find(([, t]) => re.test(t))?.[0] ?? '';
}

async function typeCell(app: App, row: number, col: string, v: number, note: string): Promise<void> {
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`, { note });
  await app.sleep(1);
  await app.press('Control+a', { target: `#txt-${col}-${row}` });
  await app.fill(`#txt-${col}-${row}`, v, { note: `${note} = ${v}` });
  await app.press('Enter', { target: `#txt-${col}-${row}` });
  await app.sleep(1.5);
}

test('Item discount on top of a scheme discount follows scheme -> discount order',
  { tag: ['@TC_CPUR_040', '@p3', '@purchase', '@discount'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_040', createsData: false });
  const inv = os.freshName('P040').replace('_', '-');
  let original: boolean | null = null;
  let now: boolean | null = null;

  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);   // QA GST Billing General: see the company note at the top
      await registeredSupplier(app);
    });

    await test.step("2. Open Purchase > Bill and click Create (F2), or press Alt+P: a new Purchase Bill opens with the 'Select Party' window", async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step("3. In Select Party pick QA_Supplier_Reg and press Enter (if 'How would you like to create your purchase bill?' appears, click 'Start Manual Entry'; close any pending order / challan window with Esc)", async () => {
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party is ${SUPPLIER}` });
    });

    await test.step('4. Invoice No.: type QA-CPUR-040 and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
      // Precondition: Item Discount enabled (Settings > Ask Bill Discount & Item Discount on Billing > Configure > Item Discount)
      original = await setTick(app, 'Item Discount', true);
      now = true;
    });

    await test.step('5. Line 1: QA_Item_GST12, Qty 10, Rate 100; Scheme 10%; Item Disc 10% (Enter after each)', async () => {
      await pur.pickItemAt(app, 0, ITEM);
      await app.press('Enter', { target: '#txt-batchLinkID-0', optional: true, note: 'Batch: keep / new (only in a batch-wise company)' });
      await pur.cellAt(app, 0, 'quantity', 10);
      await pur.cellAt(app, 0, 'free', 0);
      await pur.cellAt(app, 0, 'salePurchaseRate', 100);
      await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
      await app.fill('#txtmrp', 150, { optional: true, ifText: 'Batch Details', insideModal: true, note: 'Batch Details: M.R.P. 150 (only for a new batch)' });
      await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Batch Details: Enter' });
      const scheme = await colIdOf(app, /sch/i);
      expect(scheme, 'the purchase grid has a Scheme column').not.toBe('');
      await typeCell(app, 0, scheme, 10, 'Scheme %');
      await typeCell(app, 0, 'discount1', 10, 'Item Disc %');
    });

    await test.step('6. Read Discount Info (Scheme Disc., Item Disc.) and the line Amount', async () => {
      await app.screenshot('TC_CPUR_040');
      const info = ((await app.page.locator('xpath=(//*[contains(normalize-space(text()),"Discount Info")])[1]/ancestor::*[contains(normalize-space(.),"Item Disc")][1]')
        .first().innerText().catch(() => '')) || '').replace(/,/g, '').replace(/\s+/g, ' ');
      await app.note(`Discount Info: ${info}`);
      expect(info, 'Scheme first: 10% of 1,000 = 100.00').toMatch(/Scheme Disc\.?\s*:?\s*100\.00/i);
      expect(info, 'Item discount 10% of 900 = 90.00 (not rounded)').toMatch(/Item Disc\.?\s*:?\s*90\.00/i);
      const amount = os.num(await app.page.locator('.ag-row[row-index="0"] .ag-cell[col-id="DisplayAmount"]').first().innerText().catch(() => ''));
      expect(amount, 'Line amount 810.00 (1,000 - 100 = 900; 900 - 90 = 810)').toBe(810);
      // 810.00 + GST 12% 97.20 = 907.20: the paise stay (values are not rounded at each step on purchase)
      await app.assertVisible(pur.invoiceValue('907.20'), { note: 'Invoice Value 907.20 (810.00 + 12% GST 97.20)' });
    });

    await test.step('7. Press Esc (Close) and answer Yes to close the bill without saving', async () => {
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (original !== null && now !== original) {
        await pur.newPurchaseBill(app);
        await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the supplier list' });
        await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
        await setTick(app, 'Item Discount', original);
        await pur.leaveBill(app);
      }
    });
  }
});
