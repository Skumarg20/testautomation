// TC_CHEM_046: Pharma company with Allow Modifications and Deletion in Sale = No cannot edit or delete a bill   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run), which tried the first bill of the list (any user's bill).
// Test data the script makes itself (fresh names each run): a supplier QA_Sup_C046_<time>, a debtor QA_Party_C046_<time>,
// a batch item QA_It_C046_<time> with batch K<hhmmss> (5 pcs) and ONE saved credit sale bill of 1 pc (the sheet's
// 'at least one saved sale bill').
// Expected (sheet): Modify is refused (the bill does not open for edit); Delete is refused; the bill stays in the list.
// Live note (TC_038, QA GST Chemist): with this setting = No the bill list has NO Edit (pencil) button (view only); the
// spec accepts 'no Edit button' or 'opens without an enabled Save' as the refusal.
// Setting: 'Allow Modifications and Deletion in Sale' = No (QA Pharma baseline No). Clean-up: the setting is set to Yes
// only to delete this run's bill, then back to No (the fixture also puts the original back).
// Destructive: creates an item, a supplier, a debtor, a purchase bill and a sale bill (deleted at the end) in QA Pharma
// Distribution.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const PHARMA = 'QA Pharma Distribution';
const PARTY_BOX = '[formcontrolname="ledgerName"]';
const SETTING = 'Allow Modifications and Deletion in Sale';
const rowX = (no: string) => `//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="${no}"]]`;

test('Pharma company with Allow Modifications and Deletion in Sale = No cannot edit or delete a bill',
  { tag: ['@TC_CHEM_046', '@p2', '@sales', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_046', createsData: true });
  const t = os.freshName('x').slice(-6);
  const item = os.freshName('QA_It_C046');
  const supplier = os.freshName('QA_Sup_C046');
  const party = os.freshName('QA_Party_C046');
  const K = `K${t}`;
  let bill = '';

  await test.step('Precondition: Company QA Pharma Distribution; at least one saved sale bill (made by this run: 1 pc of a new batch item to a new debtor)', async () => {
    await app.useCompany(PHARMA);
    await td.ensureItem(app, item);
    await td.buyBatch(app, { item, batch: K, mmyy: '1228', qty: 5, supplier });
    await newBill(app, party, true);
    await pickItem(app, 0, item);
    await app.waitText('Closing Qty.', { note: 'Batch window' });
    await app.sleep(1.5);
    await takeBatch(app, K);
    await setQty(app, 0, 1);
    bill = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
    expect(bill, 'the bill has a number').toBeTruthy();
    await saveBill(app);
    await os.home(app);
  });

  await test.step("1. Check the setting in Control Room (search 'Allow Modif')", async () => {
    await app.ensureSetting(`${SETTING} = No`);
    await app.assertSetting(`${SETTING} = No`);
  });

  await test.step('2. Open Sale > Bill list', async () => {
    await os.saleBillList(app);
    await app.assertVisible(`xpath=${rowX(bill)}`, { note: `Bill ${bill} is in the list` });
  });

  await test.step('3. Select a saved bill and try Modify (Edit)', async () => {
    await app.click(`xpath=${rowX(bill)}//div[@col-id="entryNo"]`, { note: `Select bill ${bill}` });
    const edit = app.page.locator(`xpath=(${rowX(bill)}//button[starts-with(@id,"Grideditbtn")])[1]`);
    const hasEdit = await edit.isVisible().catch(() => false);
    await app.note(`Edit (pencil) on bill ${bill}: ${hasEdit ? 'shown - clicking it' : 'not shown'}`);
    if (hasEdit) {
      await app.click(`xpath=(${rowX(bill)}//button[starts-with(@id,"Grideditbtn")])[1]`, { note: `Modify bill ${bill}` });
      await app.sleep(6);
    }
    expect(await openForEdit(app, bill), 'Modify is refused: the bill does not open for edit').toBe(false);
  });

  await test.step('4. Read the message; close', async () => {
    await app.note(`After Modify: ${(await windowsText(app)).replace(/\s+/g, ' ').slice(0, 200) || '(no window)'}`);
    await app.screenshot('TC_CHEM_046_modify');
    await os.saleBillList(app);   // closes whatever opened, back on the list
  });

  let said = '';
  await test.step('5. Try Delete on the same bill', async () => {
    const toasts = os.watchToasts(app);
    await app.click(`xpath=${rowX(bill)}//div[@col-id="entryNo"]`, { note: `Select bill ${bill}` });
    await app.click(`xpath=${rowX(bill)}//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { note: 'Row menu (three dots)' });
    await app.sleep(1.5);
    const del = app.page.locator('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]').first();
    const offered = (await del.isVisible().catch(() => false)) && !/disabled/.test((await del.getAttribute('class').catch(() => '')) || '');
    await app.note(`Delete in the row menu: ${offered ? 'offered - trying it' : 'not offered'}`);
    if (offered) {
      await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { note: 'Delete' });
      await app.sleep(2);
      if (await os.seen(app, 'Do you want to delete this')) {
        await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: 'Yes, delete' });
      }
      await app.sleep(4);
    } else {
      await app.press('Escape', { note: 'Close the row menu' });
    }
    said = `${await toasts()} ${await windowsText(app)}`.replace(/\s+/g, ' ');
  });

  await test.step('6. Read the message', async () => {
    await app.note(`After Delete: ${said || '(nothing)'}`);
    await app.screenshot('TC_CHEM_046_delete');
    await os.saleBillList(app);
    expect(await os.inList(app, bill), 'Delete is refused; the bill stays in the list').toBe(true);
  });

  await test.step('Clean-up: allow deletion for a moment, delete this run\'s bill, set the setting back to No', async () => {
    await os.home(app);
    await app.setSetting(`${SETTING} = Yes`);
    await os.deleteBill(app, bill);
    await os.home(app);
    await app.setSetting(`${SETTING} = No`);
  });
});

// ------------------------------------------------------------------------------------------------ local steps

/** Is bill `no` open as an editable form (its number in the Bill No. box and an enabled F10 Save button)? */
async function openForEdit(app: App, no: string): Promise<boolean> {
  return app.page.evaluate((bill) => {
    const shown = (e: Element) => (e as HTMLElement).getClientRects().length > 0;
    const box = [...document.querySelectorAll('input[formcontrolname="entryNo"]')].find((x) => shown(x) && (x as HTMLInputElement).value.trim() === bill);
    if (!box) return false;
    return [...document.querySelectorAll('button[id^="btnSave"]')].some((b) => shown(b) && !(b as HTMLButtonElement).disabled);
  }, no);
}

/** Text of every open window (newest first). */
async function windowsText(app: App): Promise<string> {
  const ms = app.page.locator('ngb-modal-window:visible');
  const n = await ms.count().catch(() => 0);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push((await ms.nth(i).innerText().catch(() => '')) || '');
  return out.join('\n');
}

/** Alt+N new Sale Bill; Enter on Date opens 'Select Party' (when it did not open by itself); the party is created there
 *  (Create/F2, lib/outstandingSteps createParty) or searched and taken. */
async function newBill(app: App, party: string, create = false): Promise<void> {
  await os.home(app);
  await app.press('Alt+n', { note: 'Alt+N: new Sale Bill' });
  await app.waitText('Party Name');
  await app.sleep(3);
  await app.press('Enter', { unlessText: 'Select Party', note: 'Enter on Date: Select Party opens' });
  await app.sleep(2);
  await app.dblclick('xpath=//ngb-modal-window//div[@role="row"][.//div[normalize-space()="Default"]]//div[@col-id][1]', { optional: true, insideModal: true, ifText: 'Select Series', note: 'Select Series (if asked): Default' });
  await app.press('Enter', { target: 'xpath=//input[@formcontrolname="ledgerName"][not(//ngb-modal-window)]', optional: true, unlessText: 'Select Party', note: 'Enter on the Party box opens the party list' });
  await app.waitText('Select Party');
  await app.sleep(1.5);
  if (create) await os.createParty(app, party); else await os.pickParty(app, party);
  await app.assertValue(PARTY_BOX, party, { note: `Party is ${party}` });
}

/** Product cell of `row`: Select Item -> search `item` -> its row -> Enter (the batch window opens next). */
async function pickItem(app: App, row: number, item: string): Promise<void> {
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="itemLinkID"])[1]`, { note: `Product cell of row ${row + 1}` });
  await app.press('Space', { target: `#txt-itemLinkID-${row}`, optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(2);
}

/** In the batch window: click the batch's row and take it (Enter); a near-expiry question is answered Yes. */
async function takeBatch(app: App, batch: string): Promise<void> {
  await app.click(`xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName"][normalize-space()="${batch}"]`, { insideModal: true, note: `Batch ${batch}` });
  await app.sleep(1);
  await app.press('Enter', { note: `Take batch ${batch}` });
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true, ifText: 'xpir', note: 'Near-expiry question: Yes (when asked)' });
}

/** Qty of `row` (Pharma grid #txt-quantity; a two-unit grid #txt-unitToEnteredValue), Enter; the rate is kept. */
async function setQty(app: App, row: number, qty: number): Promise<void> {
  const box = (await app.page.locator(`#txt-unitToEnteredValue-${row}:visible`).count()) ? `#txt-unitToEnteredValue-${row}` : `#txt-quantity-${row}`;
  await app.press('Control+a', { target: box });
  await app.fill(box, qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: box });
  await app.sleep(1.5);
  await app.press('Enter', { target: `#txt-salePurchaseRate-${row}`, optional: true, note: 'Keep the rate' });
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true, note: "'Update Change Rate': Don't Store (when asked)" });
}

/** F10 (Bill Details / Patient / Bill Discount windows first) until Mode Of Payment; SAVE with nothing received. */
async function saveBill(app: App): Promise<void> {
  await app.pressUntil('F10', 'This is the total amount you need to collect', { note: 'F10 Save' });
  await app.clickText('SAVE', { insideModal: true, note: 'Mode Of Payment: SAVE (credit bill)' });
  await app.waitText('Sale Bill saved successfully');
}
