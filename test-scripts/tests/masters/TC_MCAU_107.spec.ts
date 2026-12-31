// TC_MCAU_107: Computer Hardware: one item can track two unique values (Serial No and MAC / Service Tag)   (P3)
// Source: test-cases/trades/trade_mobile_computer_auto.yaml (draft) + backend/config/case_details.json (the sheet steps below,
// word for word). Tracker: SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team', row 549 (Priyanka Dixit:
// "case not clear").
// Code: purchase.serialnowise.component.ts:538-560 - the duplicate check runs only on the first title
// (paramPredefineConfigLinkid1text; alerts 'Duplicate Serial' / 'Error In Application'); BillPurchaseController
// CheckDplicateParaSerialNumberItemwise (per item).
// Test data the script makes itself, only when absent and kept for the next run: Serial No. Wise group QA_Laptops_107
// (for 'Laptops': titles Item Serial Number + Service Tag, Manual Numbering) and item QA_Laptop_107 (for 'QA_Laptop')
// in it; supplier QA_Supplier_Reg when missing. The serials / tags are new each run (QA-LS-<time>-01/02/03,
// ST-<time>-01/02) because the duplicate check is per item and the item is kept; the sheet's QA-LS-01 is row 1, ST-01 its tag.
// The sheet's third result is 'record whether ST-01 is accepted (expected per code: accepted)': the code's answer is
// asserted (no 'Duplicate Serial' for the repeated Service Tag and the second bill saves) and the outcome is logged.
// Destructive: saves two purchase bills of the QA item (both deleted in the clean-up), only in the QA company.
// Written 16-Dec-2026 from the sheet steps; 30-Dec-2026 (tracker agent F5) the serial titles are typed in the group's
// Title grid (base run: the draft looked for #txtparamname), fixed test data. Live status: artifacts/tracker_2026-12-30/STATUS_F5.md.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as f5 from '../../lib/trackerF5Steps';

const COMPANY = 'QA Computer Hardware';
const GROUP = 'QA_Laptops_107';
const ITEM = 'QA_Laptop_107';
const SUPPLIER = 'QA_Supplier_Reg';
const TAG = /Service\s*Tag/i;

/** Purchase > Bill > Create, party QA_Supplier_Reg (created when missing), today's date, Invoice No. `inv`. */
async function openPurchase(app: App, inv: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party is ${SUPPLIER}` });
  await pur.billHeader(app, inv);
}

/** Line 1: Product = ITEM, Qty `qty` + Enter: the serial window opens. */
async function serialWindow(app: App, qty: number): Promise<void> {
  await pur.pickItemAt(app, 0, ITEM);
  await pur.cellAt(app, 0, 'quantity', qty);
  await app.waitText('Generate Auto Items Serial Numbers', { note: 'the serial window opens' });
  await app.sleep(1.5);
  await app.note(`serial window columns: ${JSON.stringify(await f5.windowHeads(app))}`);
  await app.screenshot(`TC_MCAU_107_serial_window_qty${qty}`);
}

/** After the serial window: keep the line's rate and discount, then F10 / End Save. Returns the toasts. */
async function saveBill(app: App): Promise<string> {
  const mark = await f5.toastMark(app);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true, note: 'P.Rate: keep' });
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'Disc: Enter' });
  await app.sleep(1.5);
  await pur.savePurchaseBill(app);
  const out = await f5.toastsSince(app, mark);
  await app.note(`bill save: the app said: ${out}`);
  await pur.leaveBill(app);
  return out;
}

test('Computer Hardware: one item can track two unique values (Serial No and MAC / Service Tag) → group Item Serial Number + Service Tag → bill 1: 2 serials with tags saved → bill 2: repeated serial refused "Duplicate Serial" → new serial + repeated Service Tag → accepted, bill saved',
  { tag: ['@TC_MCAU_107', '@p3', '@masters', '@multigroup'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_107', createsData: true });
  const st = f5.stamp();
  const sn = [1, 2, 3].map((i) => `QA-LS-${st}-0${i}`);
  const tag = [1, 2].map((i) => `ST-${st}-0${i}`);
  const inv1 = `M107A${st}`.slice(0, 16);
  const inv2 = `M107B${st}`.slice(0, 16);
  const saved: string[] = [];
  try {
    await test.step(`Preconditions: group Laptops (here ${GROUP}: Item Serial Number, Service Tag); item QA_Laptop (here ${ITEM}, Manual numbering); ${SUPPLIER}`, async () => {
      await app.useCompany(COMPANY);
      await app.assertSetting('Parameters wise Inventory = Yes');
      await f5.ensureSerialGroup(app, GROUP, ['Service Tag']);
      await f5.ensureGroupItem(app, ITEM, GROUP);
    });

    await test.step(`1. Purchase > Bill: party ${SUPPLIER}, Product QA_Laptop (here ${ITEM}), Qty 2, Enter`, async () => {
      await openPurchase(app, inv1);
      await serialWindow(app, 2);
      const n = await f5.windowRows(app);
      if (!app.failed) expect(n, 'the serial window has a numbered row for each of the 2 pieces').toBeGreaterThanOrEqual(2);
    });

    await test.step(`2. In the serial window row 1: Item Serial Number QA-LS-01 (${sn[0]}), Service Tag ST-01 (${tag[0]}); row 2: QA-LS-02 (${sn[1]}), ST-02 (${tag[1]}); MRP / Sale Rate; save the window`, async () => {
      const tc = await f5.colOf(app, TAG);
      for (const r of [0, 1]) {
        const said = await f5.setCell(app, r, f5.SERIAL_COL, sn[r], 'Item Serial Number');
        if (!app.failed) expect(said, `row ${r + 1}: serial ${sn[r]} is accepted`).not.toMatch(/Duplicate Serial|Error In Application/i);
        await f5.setCellKept(app, r, tc, tag[r], 'Service Tag');
        await f5.fillRates(app, r);
      }
      for (const r of [0, 1]) {
        if (!app.failed) expect(await f5.cellText(app, r, f5.SERIAL_COL), `row ${r + 1} serial`).toBe(sn[r]);
        if (!app.failed) expect(await f5.cellText(app, r, tc), `row ${r + 1} Service Tag`).toBe(tag[r]);
      }
      const out = await f5.saveSerialWindow(app);
      await app.note(`serial window save: ${out}`);
    });

    await test.step('3. F10 / End to save the bill; note the toast', async () => {
      const out = await saveBill(app);
      await app.note(`first bill toast: ${out}`);
      saved.push(inv1);   // the clean-up deletes it if it is listed
      await pur.findBill(app, inv1);   // asserts: the first bill is in the Purchase Bill List
      await os.home(app);
    });

    let alert = '';
    await test.step(`4. New Purchase Bill: QA_Laptop, Qty 1; Item Serial Number QA-LS-01 (${sn[0]}), Enter`, async () => {
      await openPurchase(app, inv2);
      await serialWindow(app, 1);
      alert = await f5.setCell(app, 0, f5.SERIAL_COL, sn[0], 'Item Serial Number (repeated)');
      await app.screenshot('TC_MCAU_107_duplicate');
    });

    await test.step(`5. Read the alert; change it to QA-LS-03 (${sn[2]})`, async () => {
      await app.note(`alert on the repeated serial: ${alert}`);
      if (!app.failed) expect(alert, "repeated Item Serial Number: alert 'Duplicate Serial'").toMatch(/Duplicate Serial/i);
      await app.click('#btnOk', { optional: true, insideModal: true, note: 'OK on the alert' });
      await app.sleep(1);
      // the sheet: "the cell stays for correction" - live F5_9 30-Dec-2026: after the toast the cell is still being
      // edited (its input holds the repeated serial; the row shows no serial text)
      const left = await f5.cellText(app, 0, f5.SERIAL_COL);
      const editing = app.failed ? false : (await app.page.locator(`xpath=((//ngb-modal-window)[last()]//div[@row-index="0"]//div[@col-id="${f5.SERIAL_COL}"])[1]//input`).count()) > 0;
      await app.note(`serial cell after the alert: '${left}', still being edited: ${editing}`);
      if (!app.failed) expect(editing, 'the serial cell stays (open) for correction').toBe(true);
      const said = await f5.setCell(app, 0, f5.SERIAL_COL, sn[2], 'Item Serial Number');
      if (!app.failed) expect(said, `${sn[2]} is accepted`).not.toMatch(/Duplicate Serial/i);
      if (!app.failed) expect(await f5.cellText(app, 0, f5.SERIAL_COL), `the serial is now ${sn[2]}`).toBe(sn[2]);
    });

    let tagSaid = '';
    await test.step(`6. Type Service Tag ST-01 (${tag[0]}, repeated) and press Enter; save the window and the bill`, async () => {
      const t = await f5.setCellKept(app, 0, await f5.colOf(app, TAG), tag[0], 'Service Tag (repeated)');
      tagSaid = `${t.said} | cell after Enter '${t.afterEnter}', kept '${t.kept}'`;
      await f5.fillRates(app, 0);
      tagSaid += ` | window: ${await f5.saveSerialWindow(app)}`;
      tagSaid += ` | bill: ${await saveBill(app)}`;
      saved.push(inv2);   // the clean-up deletes it if it is listed
    });

    await test.step('7. Read the result', async () => {
      await app.note(`repeated Service Tag ${tag[0]}: ${tagSaid}`);
      if (!app.failed) expect(tagSaid, 'no duplicate alert on the second title (Service Tag)').not.toMatch(/Duplicate Serial/i);
      await pur.findBill(app, inv2);   // asserts: the second bill (repeated Service Tag) is saved
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      for (const inv of saved) await pur.deleteBill(app, inv);
    });
  }
});
