// TC_CPUR_044: Purchase rate equal to zero is indicated on the item (Indicate if Billing Rate is Zero)   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run).
// Company: the sheet names QA Billing General ("any QA trade company works the same way"); QA GST Billing General
// (os.COMPANY) is used as for every purchase case of this chunk.
// Test data the script makes itself: a fresh Invoice No. per run (P044-<time>); supplier QA_Supplier_Reg / item
// QA_Item_GST12 created when missing (testData). Nothing is saved (checked in the list at the end).
// Setting: 'Indicate if Billing Rate is Zero' (CR 233) is changed in the bill's settings panel (gear #aControlRoomSetting,
// app.formSetting; options as in backend/knowledge/purchase.yaml: Indicate On Item and Bill / Indicate On Item / No).
// It is a screen setting, so the spec reads it first and puts it back in the finally block.
// Messages: the sheet gives only examples ('Are you sure you want to go with 0 rate?', '<n> items has rate value 0.
// Accept?'); they are matched loosely on their key words.
// Destructive: no bill saved; one setting changed and put back.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';
const LABEL = 'Indicate if Billing Rate is Zero';
const ON_ITEM = /(0|zero)\s*rate|rate\s*(value\s*)?(is\s*)?(0|zero)\b/i;
const AT_SAVE = /\b1\s*items?\s*ha(s|ve)\s*rate\s*value\s*0.*Accept/i;

/** The value the gear panel shows for LABEL now (the panel is opened and closed again). */
async function readScreenSetting(app: App): Promise<string> {
  await app.click('#aControlRoomSetting', { note: 'Settings (cog) icon' });
  const sel = app.page.locator(`xpath=//*[normalize-space(text())="${LABEL}"]/ancestor::*[.//select][1]//select`).first();
  if (!(await sel.isVisible().catch(() => false))) await app.clickText('Advance Setting', { optional: true });
  await sel.waitFor({ state: 'visible', timeout: 8000 });
  const v = await sel.evaluate((e) => { const x = e as HTMLSelectElement; return x.options[x.selectedIndex] ? x.options[x.selectedIndex].text.trim() : ''; });
  await app.page.evaluate(`() => { const b = [...document.querySelectorAll('button.itemcontrolClose')].find(e => {
    const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= window.innerWidth; }); if (b) b.click(); }`);
  await app.sleep(1);
  await app.note(`${LABEL} is ${v}`);
  return v;
}

/** F10 until a window opens (at most 3: Bill Discount -> Bill Value -> save); a GST Summary window is saved and passed. */
async function f10ToWindow(app: App, passGstSummary: boolean): Promise<string> {
  for (let i = 0; i < 4; i++) {
    const w = await om.windowsText(app);
    if (w.trim() && !(passGstSummary && /GST Summary/i.test(w) && !ON_ITEM.test(w))) return w;
    if (w.trim()) await pur.gstSummarySave(app);
    else await app.press('F10', { note: i ? 'F10 again' : 'F10' });
    await app.sleep(2.5);
  }
  return om.windowsText(app);
}

test('Purchase rate equal to zero is indicated on the item (Indicate if Billing Rate is Zero)',
  { tag: ['@TC_CPUR_044', '@p2', '@purchase', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_044', createsData: false });
  const inv = os.freshName('P044').replace('_', '-');
  let original = '';
  let toasts: () => Promise<string> = async () => '';

  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);
      await td.ensureItem(app, ITEM);
    });

    await test.step("2. Open Purchase > Bill and click Create (F2), or press Alt+P: a new Purchase Bill opens with the 'Select Party' window", async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step("3. In Select Party pick QA_Supplier_Reg and press Enter (if 'How would you like to create your purchase bill?' appears, click 'Start Manual Entry'; close any pending order / challan window with Esc)", async () => {
      await td.pickOrCreateSupplier(app, SUPPLIER);
    });

    await test.step('4. Invoice No.: type QA-CPUR-044 and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
    });

    await test.step("5. Click the Settings (cog) icon in the purchase bill window: the 'Purchase Bill Setting' window opens; open 'Advance Setting' and set 'Indicate if Billing Rate is Zero' (setting 233) = Indicate on Item; Esc", async () => {
      toasts = os.watchToasts(app);   // armed on the open bill (a company switch reloads the page)
      original = await readScreenSetting(app);
      await app.formSetting(`${LABEL} = Indicate On Item`);
      await app.press('Escape', { optional: true, ifText: 'Purchase Bill Setting', note: 'Esc' });
      await app.sleep(1.5);
    });

    await test.step('6. Line 1: QA_Item_GST12, Qty 5, Rate 0 (Enter); look at the row / message', async () => {
      await pur.pickItemAt(app, 0, ITEM);
      await app.press('Enter', { target: '#txt-batchLinkID-0', optional: true, note: 'Batch: keep / new (only in a batch-wise company)' });
      await pur.cellAt(app, 0, 'quantity', 5);
      await pur.cellAt(app, 0, 'free', 0);
      await pur.cellAt(app, 0, 'salePurchaseRate', 0);
      await app.sleep(1.5);
      const said = `${await om.windowsText(app)} ${await toasts()}`;
      await app.note(`After Rate 0: ${said.replace(/\s+/g, ' ').slice(0, 200)}`);
      await app.screenshot('TC_CPUR_044_on_item');
      expect(said, "Indicate on Item: the zero-rate row is indicated after entering the rate (e.g. 'Are you sure you want to go with 0 rate?')").toMatch(ON_ITEM);
      // go on with the zero rate (the case checks the save next)
      await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnYes" or normalize-space()="Yes" or normalize-space()="OK" or normalize-space()="Ok"]', { optional: true, insideModal: true, note: 'Go on with rate 0' });
      await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
      await app.fill('#txtmrp', 150, { optional: true, ifText: 'Batch Details', insideModal: true, note: 'Batch Details: M.R.P. 150 (only for a new batch)' });
      await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Batch Details: Enter' });
      await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'Disc: Enter' });
      await app.sleep(1.5);
    });

    await test.step("7. Change the setting to 'Indicate on Item and Bill' and press F10", async () => {
      await app.formSetting(`${LABEL} = Indicate On Item and Bill`);
      await app.press('Escape', { optional: true, ifText: 'Purchase Bill Setting', note: 'Esc' });
      await app.sleep(1.5);
    });

    await test.step('8. Read the question at save and answer No', async () => {
      const w = await f10ToWindow(app, true);
      await app.note(`At save: ${w.replace(/\s+/g, ' ').slice(0, 200)}`);
      await app.screenshot('TC_CPUR_044_on_bill');
      expect(w, "Indicate on Item and Bill: a confirmation at save with the count of zero-rate rows (e.g. '<n> items has rate value 0. Accept?')").toMatch(AT_SAVE);
      await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnNo" or normalize-space()="No"]', { insideModal: true, note: 'No' });
      await app.sleep(2);
    });

    await test.step('9. Change the setting to No and press F10 again; answer No / Esc if asked', async () => {
      await app.formSetting(`${LABEL} = No`);
      await app.press('Escape', { optional: true, ifText: 'Purchase Bill Setting', note: 'Esc' });
      await app.sleep(1.5);
      const w = await f10ToWindow(app, false);
      await app.note(`At save with No: ${w.replace(/\s+/g, ' ').slice(0, 200) || '(no window)'}`);
      await app.screenshot('TC_CPUR_044_no');
      expect(`${w} ${await toasts()}`, 'No: no indication').not.toMatch(ON_ITEM);
      expect(w, 'No: no zero-rate question at save').not.toMatch(AT_SAVE);
      await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnNo" or normalize-space()="No"]', { optional: true, insideModal: true, note: 'No (when asked)' });
      await app.press('Escape', { optional: true, note: 'Esc (when a window is open)' });
      await app.sleep(1.5);
    });

    await test.step('10. Press Esc (Close) and answer Yes to close the bill without saving', async () => {
      await pur.leaveBill(app);
      expect(await toasts(), 'Nothing is saved (no saved message)').not.toMatch(/saved successfully/i);
      await pur.purchaseBillList(app);
      await app.fill('#SearchBox >> visible=true', inv, { note: `Search ${inv}` });
      await app.sleep(2.5);
      await app.assertNotVisible(pur.billRow(inv), { note: 'Nothing is saved: the invoice is not in the Purchase Bill List' });
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      await pur.purchaseBillList(app);
      await pur.deleteListRow(app, inv, 'partyBillNo');   // only if a save slipped through (every step optional)
      if (original) {
        await pur.newPurchaseBill(app);
        await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the supplier list' });
        await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
        await app.formSetting(`${LABEL} = ${original}`, { note: `put the screen setting back to ${original}` });
        await pur.leaveBill(app);
      }
    });
  }
});
