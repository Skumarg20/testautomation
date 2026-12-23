// TC_CSAL_076: Credit limit action 'Stop Billing' behaviour   (P2)
// Source: test-cases/trades/common_sale.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screens reused from live-verified siblings: TC_CSAL_073 (19-Nov-2026, QA Computer Hardware: Alt+L > F2 'Create Party',
// Others > Credit Limit > + Add Details with #txtCreditLimit / #ddlCreditLimitAction, F10 save) and TC_CSAL_071
// (Only Indicate: 'Credit Limit Alert' / 'CREDIT LIMIT EXCEED' with Yes, then F10, Mode Of Payment SAVE, 'Sale Bill Saved
// Successfully'); ledger edit = Ledger list row > Edit > 'Modify Party' (lib/testData, live 15-Dec-2026).
// Test data the script makes itself: a NEW party per run (QA_Credit_076_<time>), no opening balance; the limit and the
// action are set by the steps.
// Data notes: company QA Computer Hardware (where the credit-limit siblings ran); QA_Item_GST12 1 x 600.00 = a bill
// worth more than 500 (there qty x rate is the Invoice Value, TC_CSAL_073); the total is checked before F10.
// Destructive: creates a party and (with Only Indicate) one sale bill of 600.00, which is deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';

const COMPANY = 'QA Computer Hardware';
const ITEM = 'QA_Item_GST12';
const LIMIT = 500;
const AMOUNT = 600;
const M = 'ngb-modal-window';

const modalsText = async (app: App) => (await app.page.locator(`${M}:visible`).allInnerTexts().catch(() => [])).join('\n').replace(/\s+/g, ' ');

/** Master > Ledger > F2: a plain debtor (no opening, no limit yet). */
async function createParty(app: App, party: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger list (Alt+L)' });
  await app.sleep(4);
  await app.press('F2', { note: 'Create Party' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', party, { note: `Party ${party}` });
  await app.click('#ddlstation');
  await app.fill('#ddlstation', 'Oth', { note: 'Station Others' });
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.fill('#txtMobile', '{{mobile}}', { note: 'Mobile (required)' });
  await app.press('F10', { note: 'Save the party' });
  await app.sleep(2);
  await app.click('#btn-Save', { optional: true, note: 'Save the party (button), if still open' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await os.home(app);
}

/** Ledger list > party > Edit ('Modify Party') > Others > Credit Limit > + Add Details: limit + action, Save; F10 the ledger. */
async function setCreditLimit(app: App, party: string, action: string): Promise<void> {
  await pur.openLedgerList(app, party);
  const row = `xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${party}"]]`;
  await app.click(row, { note: `Ledger ${party}` });
  await app.click(`${row}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${party} (F3)` });
  await app.waitText('Modify Party');
  await app.sleep(2);
  await app.click('xpath=//a[normalize-space()="Others"]', { note: 'Others tab' });
  await app.sleep(1.5);
  // QUESTION: on a party that already has a limit row, + Add Details was never seen live (it may add a 2nd row
  // instead of opening the first one); the sheet says to change the action there.
  await app.click('xpath=//label[normalize-space()="Credit Limit"]/following::button[1]', { note: 'Credit Limit > + Add Details' });
  await app.waitText('Credit Limit Action');
  await app.sleep(1);
  await app.click('#txtCreditLimit', { insideModal: true });
  await app.press('Control+a');
  await app.fill('#txtCreditLimit', LIMIT, { insideModal: true, note: `Limit ${LIMIT}` });
  await app.select('#ddlCreditLimitAction', action, { note: `Credit Limit Action = ${action}` });
  await app.click('xpath=//ngb-modal-window//button[@id="btn-Save"]', { insideModal: true, note: 'Update the limit' });
  await app.sleep(2);
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10: save the ledger' });
  await app.sleep(2);
  await app.click('#btn-Save', { optional: true, note: 'Save the ledger (button), if still open' });
  await app.sleep(3);
  expect(await toasts(), 'the ledger is saved').toMatch(/Successfully/i);
  await os.home(app);
}

/** New sale bill for `party`, 1 x ITEM at AMOUNT; checks the Invoice Value; returns the Bill No. */
async function billOver(app: App, party: string): Promise<string> {
  await os.newSaleBill(app);
  await os.pickParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell' });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', ITEM, { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems', note: `Take ${ITEM}` });
  await app.sleep(2);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '1', { note: 'Qty 1' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', AMOUNT, { note: `Rate ${AMOUNT}` });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { optional: true, note: 'Next line' });
  await app.sleep(1.5);
  const shown = os.num((await app.page.locator('div.bill-value-text').first().innerText().catch(() => '')).replace(/^[^:]*:/, ''));
  expect(shown, `bill worth more than ${LIMIT}: Invoice Value ${AMOUNT}.00`).toBe(AMOUNT);
  return no;
}

/** F10 until a credit-limit / stop-billing alert or the print window comes. Returns the windows' text. */
async function f10(app: App): Promise<string> {
  for (let i = 0; i < 12; i++) {
    const t = await modalsText(app);
    if (/Stop Billing|Billing Stop|CREDIT LIMIT|Select Format/i.test(t)) return t;
    if (/Mode Of Payment/i.test(t)) await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment: SAVE (credit)' });
    else if (i % 3 === 0) await app.press('F10', { note: 'F10 Save' });
    await app.sleep(1.5);
  }
  return modalsText(app);
}

test("Credit limit action 'Stop Billing' behaviour",
  { tag: ['@TC_CSAL_076', '@p2', '@sales', '@credit-limit'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_076', createsData: true });
  const party = os.freshName('QA_Credit_076');
  let saved = '';

  await test.step('Precondition: a new party for this case (Credit Limit set by the steps)', async () => {
    await app.useCompany(COMPANY);
    await createParty(app, party);
  });

  await test.step("1-2. Open Master > Ledger, edit QA_Credit (F3), go to Others > Credit Limit > + Add Details; set Limit 500 and Credit Limit Action = 'Stop Billing', Update, then F10 to save the ledger", async () => {
    await setCreditLimit(app, party, 'Stop Billing');
  });

  let alert = '';
  let stopNo = '';
  await test.step('3. Open Sale > Bill > + (Create), select QA_Credit, add items worth more than 500 and press F10', async () => {
    stopNo = await billOver(app, party);
    alert = await f10(app);
    await app.screenshot('TC_CSAL_076_stop');
  });

  await test.step('4. Read the alert title and text', async () => {
    expect(alert, "alert titled 'Stop Billing For This Party'").toMatch(/Stop Billing For This Party/i);
    expect(alert, "alert text 'Billing Stop for this Party'").toMatch(/Billing Stop for this Party/i);
    await app.click(`xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Ok" or normalize-space()="OK" or @id="btnYes"]`, { insideModal: true, optional: true, note: 'Close the alert' });
    await app.sleep(1.5);
    await app.assertNotVisible('xpath=//*[normalize-space()="Select Format"]', { note: 'Stop Billing: the bill is not saved (no print window)' });
    await app.assertValue('[formcontrolname="entryNo"]', stopNo, { note: 'still the same unsaved bill' });
    await os.home(app);
  });

  await test.step("5. Change QA_Credit's Credit Limit Action to 'Only Indicate' and repeat step 3", async () => {
    await setCreditLimit(app, party, 'Only Indicate');
    saved = await billOver(app, party);
    const toasts = os.watchToasts(app);
    let t = await f10(app);
    if (/CREDIT LIMIT/i.test(t)) {
      // Only Indicate: the limit is shown (TC_CSAL_071) and the bill goes on: Yes, then save
      expect(t, 'Only Indicate: no stop-billing alert').not.toMatch(/Stop Billing For This Party|Billing Stop/i);
      await app.click('xpath=(//button[normalize-space()="Yes"][ancestor::*[contains(.,"CREDIT LIMIT EXCEED")]])[last()]', { insideModal: true, note: 'Credit Limit Alert: Yes (go on)' });
      await app.sleep(1.5);
      t = await f10(app);
    }
    expect(t, 'Only Indicate: no stop-billing alert').not.toMatch(/Stop Billing For This Party|Billing Stop/i);
    await app.waitText('Sale Bill Saved Successfully');
    expect(await toasts(), 'Only Indicate: the same bill saves').toMatch(/Sale Bill Saved Successfully/i);
    await app.screenshot('TC_CSAL_076_indicate');
    await os.home(app);
  });

  await test.step('Clean-up: delete the bill this script saved', async () => {
    const said = await os.deleteBill(app, saved);
    expect(said, 'the test bill is deleted').not.toMatch(/Can't Delete/i);
  });
  await os.home(app);
});
