// TC_CPUR_046: Item repeated in the same purchase bill is indicated when the setting is on   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run).
// Company: the sheet names QA Billing General ("any QA trade company works the same way"); QA GST Billing General
// (os.COMPANY) is used as for every purchase case of this chunk.
// Test data the script makes itself: a fresh Invoice No. per run (P046-<time>); supplier QA_Supplier_Reg / item
// QA_Item_GST12 created when missing (testData). Nothing is saved (checked in the list at the end).
// Setting: 'Indicate if Item Repeated in Bill' (CR 223, option 'Ask Forcefully') is changed in the bill's settings panel
// (gear, app.formSetting); it is a screen setting, so the spec reads it first and puts it back in the finally block.
// The indication text is unknown (sheet: UNVERIFIED); it is matched on the words already / repeat / exist.
// Destructive: no bill saved; one setting changed and put back.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';
const LABEL = 'Indicate if Item Repeated in Bill';
const REPEATED = /(already|repeat|exist)/i;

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

test('Item repeated in the same purchase bill is indicated when the setting is on',
  { tag: ['@TC_CPUR_046', '@p3', '@purchase', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_046', createsData: false });
  const inv = os.freshName('P046').replace('_', '-');
  let original = '';
  let toasts: () => Promise<string> = async () => '';
  let said = '';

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

    await test.step('4. Invoice No.: type QA-CPUR-046 and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
      toasts = os.watchToasts(app);
    });

    await test.step("5. Click the Settings (cog) icon in the purchase bill window: the 'Purchase Bill Setting' window opens; set 'Indicate if Item Repeated in Bill' (setting 223) = Ask Forcefully and press Esc", async () => {
      original = await readScreenSetting(app);
      await app.formSetting(`${LABEL} = Ask Forcefully`);
      await app.press('Escape', { optional: true, ifText: 'Purchase Bill Setting', note: 'Esc' });
      await app.sleep(1.5);
    });

    await test.step('6. Line 1: QA_Item_GST12, Qty 1, Rate 100', async () => {
      await pur.itemLine(app, 0, ITEM, 1, 0, 100);
      expect(`${await om.windowsText(app)} ${await toasts()}`, 'no repeat indication for the first line').not.toMatch(REPEATED);
    });

    await test.step('7. Line 2: pick QA_Item_GST12 again', async () => {
      await app.press('Space', { target: '#txt-itemLinkID-1', optional: true, unlessText: 'Select Item', note: 'Open the item list on line 2' });
      await app.waitText('Select Item');
      await app.sleep(1);
      await app.fill('input#searchItems', ITEM, { insideModal: true, note: `Search ${ITEM}` });
      await app.sleep(3);
      await app.press('Enter', { target: 'input#searchItems' });
      await app.sleep(3);
      said = `${await om.windowsText(app)} ${await toasts()}`;
    });

    await test.step('8. Write down the message text', async () => {
      await app.note(`Line 2 message: ${said.replace(/\s+/g, ' ').slice(0, 200) || '(none)'}`);
      await app.screenshot('TC_CPUR_046');
      expect(said, `An indication / question shows that ${ITEM} is already in the bill`).toMatch(REPEATED);
    });

    await test.step('9. Press Esc (Close) and answer Yes to close the bill without saving', async () => {
      await app.press('Escape', { optional: true, note: 'Close the question' });
      await pur.leaveBill(app);
      await pur.purchaseBillList(app);
      await app.fill('#SearchBox >> visible=true', inv, { note: `Search ${inv}` });
      await app.sleep(2.5);
      await app.assertNotVisible(pur.billRow(inv), { note: 'Nothing is saved: the invoice is not in the Purchase Bill List' });
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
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
