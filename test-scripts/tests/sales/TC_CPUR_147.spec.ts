// TC_CPUR_147: Modify and delete a Brk/Exp Receive entry   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screens reused: Sale > Brk/Exp Receive menu entry (TC_CHEM_049, live), Select Party Create/F2 (lib/outstandingSteps),
// list date filter drop-down + 'Today' (TC_CSAL_136, 20-Nov-2026), list row Edit = button[id^="Grideditbtn"], row
// menu (three dots) > Delete > Yes (lib/outstandingSteps deleteRow pattern).
// Test data the script makes itself: a NEW party per run (QA_Party_147_<time>) and one Brk/Exp Receive from it:
// QA_Item_GST12 qty 3 (first batch offered), company QA Chemist.
// Settings for the test (put back by the fixture): 'BRK/EXP Receive' = Yes (the switch of the Sale menu entry, TC_CHEM_049;
// the sheet names 'Brk/Exp Entry').
// QUESTION: which store the receive lands in and where its stock is read are UNVERIFIED (sheet refs); the Item list stock
// is written to the log at each point, the Brk/Exp-store figures of expected 2 and 3 are not asserted.
// Destructive: creates a party and a Brk/Exp Receive entry; the entry is deleted by the case itself.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const M = 'ngb-modal-window';
const modalsText = async (app: App) => (await app.page.locator(`${M}:visible`).allInnerTexts().catch(() => [])).join('\n');
const listRow = (no: string) => `//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="${no}"]]`;

async function brkExpMenu(app: App): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]', { note: 'Side menu: Sale' });
  await app.sleep(2);
}

/** Quantity box of line 1 (chemist #txt-unitToEnteredValue-0, other trades #txt-quantity-0). */
async function qtyBox(app: App): Promise<string> {
  if (!(await app.page.locator('#txt-unitToEnteredValue-0:visible, #txt-quantity-0:visible').count())) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity" or @col-id="unitToEnteredValue"])[1]', { note: 'Qty cell of line 1' });
    await app.sleep(1);
  }
  return (await app.page.locator('#txt-unitToEnteredValue-0:visible').count()) ? '#txt-unitToEnteredValue-0' : '#txt-quantity-0';
}

/** F10 until saved / updated. Returns the toasts. */
async function save(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  for (let i = 0; i < 8 && !/successfully/i.test(await toasts()); i++) {
    const t = await modalsText(app);
    if (/Allow Without Bill No/i.test(t)) await app.click('#btnYes', { insideModal: true, note: 'Allow Without Bill No.? Yes' });
    else if (/Mode Of Payment/i.test(t)) await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment: SAVE' });
    else await app.press('F10', { note: 'F10 Save' });
    await app.sleep(2.5);
  }
  return toasts();
}

test('Modify and delete a Brk/Exp Receive entry',
  { tag: ['@TC_CPUR_147', '@p3', '@sales', '@brkexp'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_147', createsData: true });
  const party = os.freshName('QA_Party_147');
  let no = '';
  const stock: Record<string, number | null> = {};

  await test.step('Precondition: a saved Brk/Exp Receive from the customer for QA_Item_GST12 qty 3; note the stock of the item', async () => {
    await app.useCompany('QA Chemist');
    await app.setSetting('BRK/EXP Receive = Yes');
    stock.before = await td.itemStock(app, ITEM);
    await brkExpMenu(app);
    await app.click('xpath=//a[starts-with(@id,"menu-2-") and @title="Brk/Exp Receive"]/following-sibling::a[contains(@class,"addLInks")]', { note: 'Sale > Brk/Exp Receive (+)' });
    await app.waitText('Select Party');
    await app.sleep(2);
    await os.createParty(app, party);
    await app.click('xpath=//ngb-modal-window//button[contains(@class,"close")]', { insideModal: true, optional: true, note: 'Bill details: manual' });
    await app.sleep(2);
    await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
    await app.waitText('Select Item');
    await app.fill('input#searchItems', ITEM, { insideModal: true });
    await app.sleep(2.5);
    await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${ITEM}"]`, { insideModal: true });
    await app.press('Enter', { note: `Take ${ITEM}` });
    await app.sleep(2.5);
    if (await os.seen(app, 'Closing Qty.')) { await app.press('Enter', { note: 'Batch window: take the first batch' }); await app.sleep(2); }
    const q = await qtyBox(app);
    await app.press('Control+a', { target: q });
    await app.fill(q, '3', { note: 'Qty 3' });
    await app.press('Enter', { target: q });
    await app.sleep(1.5);
    no = await app.readValue('[formcontrolname="entryNo"]', 'brkNo', { note: 'Entry No.' });
    expect(await save(app), 'the Brk/Exp Receive is saved').toMatch(/Saved Successfully|successfully/i);
    await os.home(app);
    stock.afterReceive = await td.itemStock(app, ITEM);
  });

  await test.step("1. Open Sale > Brk/Exp Receive (the 'Brk/Exp Receive List' window opens)", async () => {
    await brkExpMenu(app);
    await app.click('xpath=//a[starts-with(@id,"menu-2-") and @title="Brk/Exp Receive"]', { note: 'Sale > Brk/Exp Receive' });
    await app.waitText('Brk/Exp Receive List');
    await app.sleep(3);
  });

  await test.step('2. Click the Today filter', async () => {
    await app.click('xpath=//div[contains(@class,"dropdown")][.//button[@id="listFilter"]]/button[contains(@class,"dropdown-toggle")]', { note: 'Date filter' });
    await app.click('xpath=//a[contains(@class,"dropdown-item") and normalize-space()="Today"]', { note: 'Today' });
    await app.sleep(3);
    await app.assertVisible(`xpath=${listRow(no)}`, { note: `entry ${no} is listed` });
  });

  await test.step('3. Click the Edit icon on the entry with qty 3', async () => {
    await app.click(`xpath=${listRow(no)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${no}` });
    await app.sleep(5);
    await os.okAlerts(app);
    await app.assertValue('[formcontrolname="entryNo"]', no, { note: `entry ${no} is open` });
  });

  await test.step('4. Change Qty from 3 to 2', async () => {
    const q = await qtyBox(app);
    await app.assertValue(q, '3', { note: 'Qty is 3' });
    await app.press('Control+a', { target: q });
    await app.fill(q, '2', { note: 'Qty 2' });
    await app.press('Enter', { target: q });
    await app.sleep(1.5);
  });

  await test.step('5. Click Save (F10 / End)', async () => {
    const said = await save(app);
    expect(said, "message 'Breakage Expiry Receive updated successfully'").toMatch(/Breakage Expiry Receive updated successfully/i);
    await os.home(app);
  });

  await test.step('6. Note the Brk/Exp store stock of the item', async () => {
    stock.afterModify = await td.itemStock(app, ITEM);
    await app.note(`Item list stock of ${ITEM}: before ${stock.before}, after receive ${stock.afterReceive}, after modify ${stock.afterModify}`);
  });

  await test.step('7. Back in the list click the Delete icon on the same entry and confirm with Yes', async () => {
    await brkExpMenu(app);
    await app.click('xpath=//a[starts-with(@id,"menu-2-") and @title="Brk/Exp Receive"]', { note: 'Sale > Brk/Exp Receive' });
    await app.waitText('Brk/Exp Receive List');
    await app.sleep(3);
    await app.click(`xpath=${listRow(no)}//div[@col-id="entryNo"]`, { note: `Focus row ${no}` });
    const del = app.page.locator(`xpath=${listRow(no)}//button[starts-with(@id,"Griddeletebtn") or contains(@title,"Delete")]`);
    if (await del.count()) {
      await app.click(`xpath=(${listRow(no)}//button[starts-with(@id,"Griddeletebtn") or contains(@title,"Delete")])[1]`, { note: 'Delete icon' });
    } else {
      await app.click(`xpath=${listRow(no)}//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { note: 'Row menu (three dots)' });
      await app.sleep(1.5);
      await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { note: 'Delete' });
    }
    await app.sleep(1.5);
    await app.click(`${M} #btnYes >> visible=true`, { insideModal: true, note: 'Yes, delete' });
    await app.sleep(3);
    expect(await os.inList(app, no), 'after delete the entry leaves the list').toBe(false);
  });

  await test.step('8. Note the Brk/Exp store stock of the item again', async () => {
    stock.afterDelete = await td.itemStock(app, ITEM);
    await app.note(`Item list stock of ${ITEM} after delete: ${stock.afterDelete} (before the receive: ${stock.before})`);
    await os.home(app);
  });
});
