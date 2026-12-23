// TC_COTH_190: Daily flow 19: item and party created during billing appear in masters and reports   (P2; QA GST Billing General)
// Source: test-cases/trades/common_other_e2e.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it changed the bill's own 'Ask Party' screen setting, typed the
// tax category key by key (that picked a wrong category live, TC_CMAS_063) and did not check the balance or the stock.
// Test data the script makes itself (fresh names each run): party QA_NEWP_190_<ddHHmmss> (the sheet's QA-NEWP-<run>) and
// item QA_NEWI_190_<ddHHmmss> (the sheet's QA-NEWI-<run>): '_' instead of '-' as in every QA name of the company.
// Selectors and keys of the proven flows: Select Party > F2 Create Ledger (lib/outstandingSteps createParty, live
// 11-Dec-2026); Create Item lookups picked from their suggestion list (masters/TC_MSTR_005, passed); Modify Party via the
// row's Edit button (lib/testData openLedgerEdit, live 15-Dec-2026); item stock column 'Opening' (lib/purchaseSteps).
// Expected values derived from the data the script types: 1 x S.Rate 100 + GST 12% (Exclusive) = 112.00.
// QUESTION: the new item has no stock; whether the bill may sell it depends on the negative-stock setting (sheet ref:
// UNVERIFIED). The sheet expects the stock to go down by 1 (0 -> -1); if the bill is refused, the test fails there.
// Destructive: creates a party, an item and a sale bill; the bill is deleted at the end (the masters stay, fresh names).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const RATE = 100;
const GST = 12;
const AMOUNT = +(1 * RATE * (1 + GST / 100)).toFixed(2);   // 112
const STATE_BOX = 'xpath=//*[normalize-space(text())="State"]/following::input[1]';

const pickOption = async (app: App, box: string, typed: string, option: string) => {
  await app.click(box);
  await app.fill(box, typed, { note: `${box}: ${typed}` });
  await app.sleep(2.5);
  await app.click(`xpath=//*[@role="option"][normalize-space()="${option}"]`, { note: `Pick ${option}` });
  await app.sleep(1);
};
const ledgerRow = (name: string) => `//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${name}"]]`;
const itemRow = (name: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${name}"]]`;

test('Daily flow 19: item and party created during billing appear in masters and reports',
  { tag: ['@TC_COTH_190', '@p2', '@masters', '@daily-flow'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_190', createsData: true });
  const party = os.freshName('QA_NEWP_190');
  const item = os.freshName('QA_NEWI_190');
  let state = '';
  let mobile = '';
  let bill = '';

  try {
    await test.step('1. Press Alt+N (Sale > Bill): \'Select Party\' opens', async () => {
      await app.useCompany(os.COMPANY);
      await app.ensureSetting('Calculation Type in Sale #1 = Exclusive');   // precondition: tax added on top of the rate
      await os.newSaleBill(app);
    });

    await test.step('2. In the party list press F2 (Create): the new ledger form opens', async () => {
      await app.press('F2', { target: 'input#SearchBox', note: 'Create/F2 in Select Party' });
      await app.waitText('Create Ledger');
      await app.sleep(2);
    });

    await test.step('3. Ledger Name QA-NEWP-<run>, Group Sundry Debtors, State, Mobile; save with F10 / End; the bill now shows the new party', async () => {
      await app.fill('#txtlegername', party, { insideModal: true, note: `Ledger Name ${party}` });
      await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Group Sundry Debtors' });
      state = (await app.readValue(STATE_BOX, 'state', { note: 'State (the company state is offered)' })).trim();
      if (!app.failed) expect(state, 'a State is on the ledger').toBeTruthy();
      await app.click('#ddlstation', { insideModal: true });
      await app.fill('#ddlstation', 'Oth', { insideModal: true });
      await app.sleep(2);
      await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { insideModal: true, note: 'Station Others' });
      await app.fill('#txtMobile', '{{mobile}}', { insideModal: true, note: 'Mobile' });
      mobile = (await app.readValue('#txtMobile', 'mobile')).trim();
      await app.press('F10', { target: '#txtMobile', note: 'F10 save the ledger' });
      await app.waitText('Record Saved Successfully');
      await app.sleep(2);
      await app.press('Escape', { note: 'Close the cleared Create Ledger window' });
      await app.waitText('Are you sure you want to close?');
      await app.click('#btnYes', { insideModal: true });
      await app.sleep(2);
      await os.pickParty(app, party);
      await app.assertValue('[formcontrolname="ledgerName"]', party, { note: 'the bill shows the new party' });
    });

    await test.step('4. In the Product cell open the item list and press F2 (Create)', async () => {
      await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
      await app.waitText('Select Item');
      await app.sleep(1.5);
      await app.press('F2', { target: 'input#searchItems', note: 'Create/F2 in Select Item' });
      await app.waitText('Create Item');
      await app.sleep(3);
    });

    await test.step('5. Item Name QA-NEWI-<run>, HSN/SAC, GST 12%, S.Rate 100; save with F10 / End; the item comes into the line', async () => {
      await app.fill('#txtProduct', item, { note: `Item Name ${item}` });
      await pickOption(app, '#unit', 'PCS', 'PCS');
      await pickOption(app, '#hsn', '12345678', '12345678');
      await pickOption(app, '#taxxCategory', `GST Sale - ${GST}`, `GST Sale - ${GST}%`);
      await app.assertValue('#taxxCategory', `GST Sale - ${GST}%`);
      await app.click('#txtcompName');
      await app.fill('#txtcompName', 'Others', { note: 'Company Others' });
      await app.waitText('Select Agency');
      await app.sleep(1.5);
      await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true });
      await app.sleep(2);
      await app.fill('#txtratea', RATE, { note: `S.Rate ${RATE}` });
      await app.press('F10', { note: 'F10 save the item' });
      await app.waitText('Record Saved Successfully');
      await app.click('#btnNo', { optional: true, insideModal: true, ifText: 'Do you want to add item Opening', note: 'No opening stock (when asked)' });
      await app.sleep(2);
      // the item list may still be open with the new item: take it
      await app.fill('input#searchItems', item, { optional: true, insideModal: true, ifText: 'Select Item', note: `Search ${item}` });
      await app.press('Enter', { target: 'input#searchItems', optional: true, ifText: 'Select Item', note: `Take ${item}` });
      await app.sleep(2);
      await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: 'the item is in the line' });
    });

    await test.step('6. Qty 1, Enter, Enter', async () => {
      if (!app.failed && !(await app.page.locator('#txt-quantity-0:visible').count())) {
        await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
        await app.sleep(1);
      }
      await app.press('Control+a', { target: '#txt-quantity-0' });
      await app.fill('#txt-quantity-0', 1, { note: 'Qty 1' });
      await app.press('Enter', { target: '#txt-quantity-0' });
      await app.sleep(1.5);
      await app.press('Enter', { note: `Rate stays ${RATE}` });
      await app.sleep(1.5);
      await app.assertVisible(
        `xpath=//div[contains(@class,"bill-value-text")][contains(translate(normalize-space(.),",",""),"${AMOUNT.toFixed(2)}")]`,
        { note: `Invoice Value ${AMOUNT.toFixed(2)} (1 x ${RATE} + ${GST}% GST)` });
      bill = (await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' })).trim();
    });

    await test.step("7. Press F10 (the first F10 moves to the customer field), then F10 / End again to save; if a 'Mode Of Payment' window opens, click SAVE (bill stays unpaid on the party); the 'Select Format' print window opening = bill saved; press Esc to close it", async () => {
      await os.saveBill(app);   // F10 until a window comes, Mode Of Payment SAVE with nothing paid, 'Sale Bill Saved Successfully', print window closed
      if (!app.failed) expect(bill, 'the saved bill has a number').toBeTruthy();
      await os.openBill(app, bill);
      await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `the saved bill shows party ${party}` });
      await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `the saved bill shows item ${item}` });
      await os.home(app);
    });

    await test.step('8. Open Master > Accounts Master > Ledger, search QA-NEWP-<run>; open it and read the fields', async () => {
      await os.home(app);
      await app.press('Alt+l', { note: 'Master > Accounts Master > Ledger (Alt+L)' });
      await app.waitText('Ledger Master');
      await app.sleep(2);
      await app.fill('input[placeholder="Search here.."]', party, { note: `Search ${party}` });
      await app.sleep(3);
      await app.assertVisible(`xpath=${ledgerRow(party)}`, { note: 'the party is in the Ledger list' });
      const balance = await app.readValue(`xpath=(${ledgerRow(party)})[1]//div[@col-id="0"]`, 'balance', { note: 'Balance of the party' });
      if (!app.failed) {
        expect(os.num(balance), `the party balance includes the bill (${AMOUNT})`).toBe(AMOUNT);
        expect(balance, 'the bill is owed by the party (Dr)').toMatch(/Dr/i);
      }
      await app.click(`xpath=${ledgerRow(party)}`, { note: `Ledger ${party}` });
      await app.click(`xpath=${ledgerRow(party)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${party}` });
      await app.waitText('Modify Party');
      await app.sleep(2);
      await app.assertValue('#txtlegername', party, { note: 'name' });
      await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'group' });
      await app.assertValue(STATE_BOX, state, { note: `state ${state}` });
      await app.assertValue('#txtMobile', mobile, { note: `mobile ${mobile}` });
      await app.screenshot('TC_COTH_190_party');
      await os.home(app);
    });

    await test.step('9. Open Master > Inventory Master > Item, search QA-NEWI-<run>; read its fields and stock', async () => {
      await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Alt+I)' });
      await app.waitText('Item List');
      await app.sleep(2);
      await app.fill('input[placeholder="Search here.."]', item, { note: `Search ${item}` });
      await app.sleep(3);
      await app.assertVisible(`xpath=${itemRow(item)}`, { note: 'the item is in the Item list' });
      const stock = await app.readValue(`xpath=(${itemRow(item)})[1]//div[@col-id="Opening"]`, 'stock', { note: 'Stock of the item' });
      if (!app.failed) expect(os.num(stock), 'item stock reduced by 1 (no stock before the bill)').toBe(-1);
      await app.click(`xpath=${itemRow(item)}//div[@col-id="Product"]`, { note: `Select ${item}` });
      await app.press('F3', { note: 'F3 Edit' });
      await app.waitText('Modify Item');
      await app.sleep(2);
      await app.assertValue('#txtProduct', item, { note: 'name' });
      const hsn = await app.readValue('#hsn', 'hsn');
      if (!app.failed) expect(hsn, 'HSN/SAC as typed').toMatch(/^12345678\b/);
      await app.assertValue('#taxxCategory', `GST Sale - ${GST}%`, { note: 'GST 12%' });
      const rate = await app.readValue('#txtratea', 'srate');
      if (!app.failed) expect(os.num(rate), 'S.Rate as typed').toBe(RATE);
      await app.screenshot('TC_COTH_190_item');
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (bill) {
        const said = await os.deleteBill(app, bill);
        await app.note(`Clean-up: bill ${bill} deleted (${said.trim().slice(0, 120)})`);
      }
      await os.home(app);
    });
  }
});
