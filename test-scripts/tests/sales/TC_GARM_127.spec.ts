// TC_GARM_127: Barcode Required = Batch wise in a garment company - variant barcode no longer found   (P2)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) checked neither the alert text nor the Parameter Info panel.
// Test data: QA_Shirt variant barcode B1 = 11110001 (Black/S, sale rate 300 in the QA Garment setup of 19-Nov-2026);
// its sale rate is READ from the variant window ('Show All Parameter') before the case, so the rate check uses the data
// as it is (TODO live: the sale-rate column of that window is found by its header 'Sale Rate').
// Scan and Parameter Info panel as in the passing sales/TC_GARM_086 (Barcode cell -> #txt-tmp_barcode-0 -> Enter;
// <side-screen> with one <p> per value).
// Settings: Control Room 'Barcode Required' = Batch wise for steps 1-5, back to 'Parameter wise' in step 6 (the fixture
// also puts back the original value).
// Not destructive: nothing is saved (Esc + Yes); the setting is restored.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as id from '../../lib/invoiceDesign';
import * as bs from '../../lib/barcodeSteps';

const CO = 'QA Garment';
const SHIRT = 'QA_Shirt';
const B1 = '11110001';

/** New sale bill on Cash Account, B1 typed in the first Barcode cell + Enter. Returns what the app said. */
async function scanB1(app: App): Promise<string> {
  await os.home(app);
  await app.openScreen('sale_bill', { note: 'Sale > Bill, Alt+N' });
  await app.waitText('Invoice Value');
  await app.sleep(3);
  await app.click('xpath=//input[contains(@class,"mydate")]', { note: 'Bill Date' });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Cash Account: close the party list when it opened' });
  const since = await bs.mark(app);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]', { note: 'Barcode cell of line 1' });
  await app.fill('#txt-tmp_barcode-0', B1, { note: `Barcode ${B1}` });
  await app.press('Enter');
  await app.sleep(3);
  return bs.said(app, since);
}

/** Sale rate of the variant row B1 in the variant window of a new sale bill (bill left unsaved). */
async function rateOfB1(app: App): Promise<number> {
  await os.home(app);
  await app.openScreen('sale_bill', { note: 'Sale > Bill (only to read the variant rate)' });
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.press('Escape', { optional: true, ifText: 'Select Party' });
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.press('Enter');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', SHIRT, { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { note: 'QA_Shirt: variant list' });
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  const rate = String(await app.page.evaluate((bc) => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop();
    if (!m) return '';
    const head = [...m.querySelectorAll('.ag-header-cell[col-id]')].find((h) => /sale\s*rate/i.test((h as HTMLElement).innerText || ''));
    const row = [...m.querySelectorAll('[role=row][row-index]')].find((r) => ((r.querySelector('[col-id="BarCode"]') as HTMLElement | null)?.innerText || '').includes(bc));
    const idx = row?.getAttribute('row-index');
    const cell = head && idx !== undefined ? [...m.querySelectorAll(`[role=row][row-index="${idx}"] [col-id="${head.getAttribute('col-id')}"]`)].pop() as HTMLElement | undefined : undefined;
    return cell ? cell.innerText.trim() : '';
  }, B1).catch(() => ''));
  await app.note(`Variant ${B1} sale rate in the variant window: "${rate}"`);
  await app.press('Escape');
  await id.leaveSaleBill(app);
  return os.num(rate);
}

test('Barcode Required = Batch wise in a garment company → QA Garment → Barcode Required = Batch wise → new Sale Bill, scan 11110001 → alert Barcode Not Available → Esc → back to Parameter wise → scan 11110001 → row 1 QA_Shirt Black/S qty 1 at its sale rate, Parameter Info Black / S / 11110001 → nothing saved',
  { tag: ['@TC_GARM_127', '@p2', '@sales', '@garment', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_127', createsData: false });
  let rate = 0;

  await app.useCompany(CO);
  rate = await rateOfB1(app);
  if (!app.failed) expect(rate, `precondition: variant ${B1} has a sale rate`).toBeGreaterThan(0);

  try {
    await test.step("1. Click the gear icon (Control Room) > Configure, type 'Barcode Required' in the Search box; set it to 'Batch wise'; Save and answer Yes to the confirmation pop-ups", async () => {
      await app.setSetting('Barcode Required = Batch wise');
    });

    await test.step('2-4. Press Alt+N for a new sale bill; click the Date and press Enter; click the first Barcode cell; type 11110001 and press Enter; read the alert / row 1', async () => {
      const said = await scanB1(app);
      await app.screenshot('TC_GARM_127_batch_wise');
      if (app.failed) return;
      await app.note(`Batch wise, ${B1}: ${said || '(nothing shown)'}`);
      // QUESTION: the sheet allows "unless it equals a batch barcode"; QA Garment has no batch barcode 11110001, so the alert is asserted
      expect(said, "Under Batch wise: alert 'Barcode Not Available' for 11110001").toMatch(/Barcode Not Available/i);
      expect(await app.page.locator(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and normalize-space()="${SHIRT}"]`).count(), 'row 1 stays empty').toBe(0);
    });

    await test.step('5. Press Esc and answer Yes to close the bill without saving', async () => {
      await bs.okAlert(app);
      await id.leaveSaleBill(app);
    });

    await test.step("6. Click the gear icon (Control Room) > Configure, type 'Barcode Required' in the Search box; set it back to 'Parameter wise'; Save, Yes", async () => {
      await app.setSetting('Barcode Required = Parameter wise');
    });

    await test.step('7. Open a new sale bill again, scan 11110001, press Enter; read row 1 and the Parameter Info panel; Esc, Yes', async () => {
      await scanB1(app);
      await app.screenshot('TC_GARM_127_parameter_wise');
      await app.assertVisible(`xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="${SHIRT}"]][.//div[@col-id="quantity" and contains(.,"1.00")]]`,
        { note: 'row 1 = QA_Shirt, qty 1' });
      await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate" and contains(.,"${rate.toFixed(2)}")]`, { note: `at its sale rate ${rate.toFixed(2)}` });
      await app.assertVisible(`xpath=//side-screen[.//p[normalize-space()="Black"]][.//p[normalize-space()="S"]][.//p[normalize-space()="${B1}"]]`,
        { note: `Parameter Info shows Black / S / ${B1}` });
      await id.leaveSaleBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await id.leaveSaleBill(app);
      await app.setSetting('Barcode Required = Parameter wise');   // 'setting restored' (also when a step failed)
      await os.home(app);
    });
  }
});
