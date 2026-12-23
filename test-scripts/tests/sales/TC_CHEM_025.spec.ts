// TC_CHEM_025: Expiry is not re-validated on the server: a bill saved with an expiring batch stays valid after expiry   (P3)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screens from live-verified siblings in QA Pharma Distribution (TC_CHEM_021 / 022, 20-Nov-2026): Alt+N 'Party Name',
// Enter on Date -> 'Select Party', typing QA_BATCH_ITEM, batch window 'Closing Qty.', typing the batch selects its row,
// line batch cell col-id batchLinkID; bill date box input[id^="txtbillDate"] (TC_ACC_058, fixed date); Sale Bill list
// custom date filter #txtfromDate / #txttoDate + Apply (TC_CSAL_136); row Edit button[id^="Grideditbtn"] (lib/outstandingSteps).
// Test data the script makes itself: one sale bill dated 01-09-2026 (before the batch expired) for QA_Party_Debtor with
// QA_BATCH_ITEM batch QA_B_EXP (exp 10-2026) qty 1 - the sheet's 'bill saved earlier while the batch was not yet expired'.
// Data notes: QA_B_EXP is the QA company's expired batch (an expired batch cannot be bought by the script, live
// 15-Dec-2026). 01-09-2026 is in the financial year 2026-27; Control Room 'Sale BackDate Billing' = Yes for the test
// (put back by the fixture). A near-expiry confirmation while making the back-dated bill is answered Yes / Ok.
// The sheet's 'note whether the client shows an expiry warning on modify' is written to the log (no pass/fail).
// Destructive: creates one back-dated sale bill (kept: the case is about keeping it valid).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Pharma Distribution';
const PARTY = 'QA_Party_Debtor';
const ITEM = 'QA_BATCH_ITEM';
const BATCH = 'QA_B_EXP';
const BILL_DATE = '01-09-2026';
const M = 'ngb-modal-window';
const modalsText = async (app: App) => (await app.page.locator(`${M}:visible`).allInnerTexts().catch(() => [])).join('\n').replace(/\s+/g, ' ');
const lineBatch = `xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"${BATCH}")])[1]`;

/** F10 until saved/updated; answers Mode Of Payment (SAVE) and confirmations (Yes / Ok). Returns toasts + windows seen. */
async function save(app: App, done: RegExp): Promise<string> {
  const toasts = os.watchToasts(app);
  let seenText = '';
  for (let i = 0; i < 10 && !done.test(await toasts()); i++) {
    const t = await modalsText(app);
    if (t) seenText += ' | ' + t.slice(0, 200);
    if (/Mode Of Payment/i.test(t)) await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment: SAVE' });
    else if (/Select Format/.test(t)) break;
    else if (await app.page.locator(`${M} #btnYes >> visible=true`).count()) await app.click(`${M} #btnYes >> visible=true`, { insideModal: true, note: `Answer Yes: ${t.slice(0, 80)}` });
    else await app.press('F10', { note: 'F10 Save' });
    await app.sleep(2.5);
  }
  return `${await toasts()} ${seenText}`;
}

/** Sale Bill list, custom date BILL_DATE..BILL_DATE, Edit of bill `no`. Returns alerts shown on opening. */
async function openBillOn(app: App, no: string): Promise<string> {
  await os.saleBillList(app);
  await app.click('xpath=//div[contains(@class,"dropdown")][.//button[@id="listFilter"]]/button[contains(@class,"dropdown-toggle")]', { note: 'Date filter' });
  await app.sleep(1);
  await app.fill('xpath=//input[@id="txtfromDate"]', BILL_DATE, { fixedDate: true, note: `From ${BILL_DATE}` });
  await app.fill('xpath=//input[@id="txttoDate"]', BILL_DATE, { fixedDate: true, note: `To ${BILL_DATE}` });
  await app.click('xpath=//button[normalize-space()="Apply"]', { note: 'Apply' });
  await app.sleep(4);
  const row = `//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="${no}"]]`;
  await app.assertVisible(`xpath=${row}`, { note: `bill ${no} is listed` });
  await app.click(`xpath=${row}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit bill ${no} (Modify)` });
  await app.sleep(6);
  const alerts = await os.okAlerts(app);
  await app.assertValue('[formcontrolname="entryNo"]', no, { note: `bill ${no} is open` });
  return alerts;
}

test('Expiry is not re-validated on the server: a bill saved with an expiring batch stays valid after expiry',
  { tag: ['@TC_CHEM_025', '@p3', '@sales', '@expiry'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_025', createsData: true });
  let bill = '';

  await test.step('Precondition: Sale BackDate Billing = Yes; a sale bill saved with batch QA_B_EXP while it was not yet expired (dated 01-09-2026)', async () => {
    await app.useCompany(COMPANY);
    await app.setSetting('Sale BackDate Billing = Yes');
    await os.home(app);
    await app.press('Alt+N', { note: 'New Sale Bill' });
    await app.waitText('Party Name');
    await app.sleep(3);
    await app.fill('input[id^="txtbillDate"]', BILL_DATE, { fixedDate: true, note: `Bill date ${BILL_DATE}` });
    await app.press('Enter', { target: 'input[id^="txtbillDate"]', note: 'Date -> party list' });
    await app.waitText('Select Party');
    await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${PARTY}"]`, { insideModal: true });
    await app.press('Enter');
    await app.sleep(3);
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell' });
    for (const ch of ITEM) await app.press(ch, { note: `Type ${ITEM}` });
    await app.sleep(3);
    await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${ITEM}"]`, { insideModal: true });
    await app.waitText('Closing Qty.', { note: 'Batch window' });
    await app.sleep(1.5);
    for (const ch of BATCH) await app.press(ch, { note: `Type ${BATCH}` });
    await app.sleep(2);
    await app.press('Enter', { note: `Select ${BATCH}` });
    await app.sleep(2);
    await app.click(`${M} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Near-expiry confirmation: Yes (when asked)' });
    await app.assertVisible(lineBatch, { note: `${BATCH} is on the line of the bill dated ${BILL_DATE}` });
    const q = (await app.page.locator('#txt-unitToEnteredValue-0:visible').count()) ? '#txt-unitToEnteredValue-0' : '#txt-quantity-0';
    await app.press('Control+a', { target: q });
    await app.fill(q, '1', { note: 'Qty 1' });
    await app.press('Enter', { target: q });
    await app.sleep(1.5);
    bill = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
    expect(await save(app, /Sale Bill Saved Successfully/), `the bill dated ${BILL_DATE} is saved`).toMatch(/Sale Bill Saved Successfully/);
    await os.home(app);
  });

  await test.step('1-2. Open Sale > Bill list; select the bill that has QA_B_EXP and open it for Modify (Edit)', async () => {
    const alerts = await openBillOn(app, bill);
    if (alerts) await app.note(`On opening: ${alerts}`);
    await app.assertVisible(lineBatch, { note: `${BATCH} line is there` });
  });

  let said = '';
  await test.step('3-4. Do not change the item line; change only Remarks (or nothing); press F10 (Save)', async () => {
    said = await save(app, /Sale Bill Updated Successfully/);
  });

  await test.step('5. Read any warning shown', async () => {
    await app.note(`Shown on the modify save (for the PO): ${said.trim() || '(nothing)'}`);
    await app.note(`Expiry warning on modify: ${/Expired|Near Expiry/i.test(said) ? 'YES' : 'no'}`);
    expect(said, 'the bill saves').toMatch(/Sale Bill Updated Successfully/);
    await os.home(app);
  });

  await test.step('6. Reopen the bill and look at the line', async () => {
    await openBillOn(app, bill);
    await app.assertVisible(lineBatch, { note: `the ${BATCH} line is kept` });
    await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${ITEM}")]`, { note: `item ${ITEM} unchanged` });
    await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" or @col-id="unitToEnteredValue"][starts-with(normalize-space(.),"1")]', { note: 'qty 1 unchanged' });
    await app.screenshot('TC_CHEM_025');
    await os.home(app);
  });
});
