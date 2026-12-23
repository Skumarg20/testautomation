// TC_CSAL_074: Party with Cr balance gets limit + balance as available credit   (P2)
// Source: test-cases/trades/common_sale.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run). Ledger + credit limit screens as in the live-verified
// sibling tests/sales/TC_CSAL_073 (19-Nov-2026, QA Computer Hardware): Alt+L > F2 'Create Party', #txtOpeningBalance +
// #ddlIsDebitCredit, Others > Credit Limit > + Add Details (#txtCreditLimit, #ddlCreditLimitAction), F10 > opening bill
// window 'Bill Value Total' > Save, 'CREDIT LIMIT EXCEED' alert with Ok.
// Test data the script makes itself: a NEW party per run (QA_Credit_074_<time>) with opening balance 200 Cr (the
// advance), Credit Limit 500, Credit Limit Action Follow Strictly.
// Data notes: company QA Computer Hardware (the YAML's company, where TC_CSAL_073 ran); there QA_Item_GST12 qty x rate is
// the Invoice Value (TC_CSAL_073: 3 x 100.20 = 300.600), so 1 x 700.00 / 1 x 700.01 make the totals; each total is
// checked on screen before F10.
// Destructive: creates a party and a sale bill of 700.00 in the QA company; the 700.00 bill is deleted again (see step 4).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';

const COMPANY = 'QA Computer Hardware';
const ITEM = 'QA_Item_GST12';
const LIMIT = 500;
const ADVANCE = 200;
const M = 'ngb-modal-window';

/** Master > Ledger > F2: party with an opening `ADVANCE` Cr and Credit Limit `LIMIT`, action Follow Strictly. */
async function createCreditParty(app: App, party: string): Promise<void> {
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
  await app.click('#txtOpeningBalance');
  await app.press('Control+a');
  await app.fill('#txtOpeningBalance', ADVANCE, { note: `Opening ${ADVANCE}` });
  await app.select('#ddlIsDebitCredit', 'Cr', { note: 'Cr balance (advance)' });
  await app.fill('#txtMobile', '{{mobile}}', { note: 'Mobile (required)' });
  await app.click('xpath=//a[normalize-space()="Others"]', { note: 'Others tab' });
  await app.sleep(1.5);
  await app.click('xpath=//label[normalize-space()="Credit Limit"]/following::button[1]', { note: 'Credit Limit > + Add Details' });
  await app.waitText('Credit Limit Action');
  await app.sleep(1);
  await app.click('#txtCreditLimit', { insideModal: true });
  await app.press('Control+a');
  await app.fill('#txtCreditLimit', LIMIT, { insideModal: true, note: `Credit Limit ${LIMIT}` });
  await app.select('#ddlCreditLimitAction', 'Follow Strictly');
  await app.click(`xpath=//ngb-modal-window//button[@id="btn-Save"]`, { insideModal: true, note: 'Save the limit' });
  await app.sleep(2);
  await app.press('F10', { note: 'Save the party: the opening bill window opens' });
  await app.waitText('Bill Value Total');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true, note: `Save the opening row (${ADVANCE} Cr)` });
  await app.sleep(3);
  await app.click('#btn-Save', { optional: true, note: 'Save the party' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await os.home(app);
}

/** New sale bill for `party`, 1 x ITEM at `rate`; checks the Invoice Value is exactly `rate`; returns the Bill No. */
async function billOf(app: App, party: string, rate: number): Promise<string> {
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
  await app.fill('#txt-salePurchaseRate-0', rate, { note: `Rate ${rate}` });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { optional: true, note: 'Next line' });
  await app.sleep(1.5);
  const shown = os.num((await app.page.locator('div.bill-value-text').first().innerText().catch(() => '')).replace(/^[^:]*:/, ''));
  expect(shown, `Invoice Value is exactly ${rate.toFixed(2)}`).toBe(rate);
  return no;
}

/** F10 until the bill saves ('Select Format') or the credit-limit alert comes. Returns the alert text ('' = saved). */
async function trySave(app: App): Promise<string> {
  const page = app.page;
  for (let i = 0; i < 12; i++) {
    const t = (await page.locator(`${M}:visible`).allInnerTexts().catch(() => [])).join('\n');
    if (/CREDIT LIMIT EXCEED|Credit Limit/i.test(t)) return t.replace(/\s+/g, ' ');
    if (/Select Format/.test(t)) return '';
    if (/Mode Of Payment/i.test(t)) {
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment: SAVE (credit)' });
    } else if (i % 3 === 0) {
      await app.press('F10', { note: 'F10 Save' });
    }
    await app.sleep(1.5);
  }
  return (await page.locator(`${M}:visible`).allInnerTexts().catch(() => [])).join(' ').replace(/\s+/g, ' ');
}

test("Party with Cr balance gets limit + balance as available credit",
  { tag: ['@TC_CSAL_074', '@p2', '@sales', '@credit-limit'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_074', createsData: true });
  const party = os.freshName('QA_Credit_074');
  const available = LIMIT + ADVANCE;            // 700.00
  let bill700 = '';

  await test.step('Precondition: new party with Credit Limit 500, Follow Strictly, and an advance (Cr balance) of 200', async () => {
    await app.useCompany(COMPANY);
    await createCreditParty(app, party);
  });

  await test.step('1. Open Report > Ledger for QA_Credit and confirm closing balance 200.00 Cr', async () => {
    const bal = await omore.ledgerBalance(app, party);
    expect(os.num(bal), 'closing balance 200.00').toBe(ADVANCE);
    expect(bal, 'the balance is Cr (advance)').toMatch(/Cr/i);
  });

  await test.step('2-3. Open Sale > Bill > + (Create), select QA_Credit; add items so the invoice total is exactly 700.00 and press F10', async () => {
    bill700 = await billOf(app, party, available);
  });

  await test.step('4. Note the result', async () => {
    const alert = await trySave(app);
    await app.screenshot('TC_CSAL_074_700');
    // QUESTION: live evidence of the sibling TC_CSAL_073 (19-Nov-2026): a bill exactly equal to the available limit got
    // 'CREDIT LIMIT EXCEED' and was not saved. The sheet expects 700.00 to save (available = 500 + 200 = 700); asserted as the sheet says.
    expect(alert, '700.00 saves without a credit-limit block (available = 500 + 200 = 700)').toBe('');
    await app.waitText('Sale Bill Saved Successfully', { optional: true });
    // the 700.00 bill is this script's own data: it is deleted so the 700.01 bill meets the same balance (200 Cr), as
    // the sheet's 'excess 0.01' assumes
    await os.home(app);
    const said = await os.deleteBill(app, bill700);
    expect(said, 'the 700.00 bill is deleted again').not.toMatch(/Can't Delete/i);
  });

  await test.step('5. Make a new bill for QA_Credit with total 700.01 and press F10', async () => {
    const no = await billOf(app, party, available + 0.01);
    const alert = await trySave(app);
    await app.screenshot('TC_CSAL_074_700_01');
    expect(alert, '700.01 is blocked by the credit-limit alert').toMatch(/CREDIT LIMIT EXCEED/i);
    // party balance in the alert = 700.01 - 200 = 500.01 against the limit 500: excess 0.01
    expect(alert, 'the alert shows the party balance 500.01 (excess 0.01 over 500)').toContain((available + 0.01 - ADVANCE).toFixed(2));
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true, note: 'Ok on the Credit Limit alert' });
    await app.sleep(1.5);
    await app.assertNotVisible('xpath=//*[normalize-space()="Select Format"]', { note: 'not saved: no print window' });
    await app.assertValue('[formcontrolname="entryNo"]', no, { note: 'still the same unsaved bill' });
  });

  await os.home(app);
});
