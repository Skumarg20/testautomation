// TC_CSAL_064: Freight charge on a sale bill posts its own ledger line in the voucher   (P1)
// Source: test-cases/trades/common_sale.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it billed the shared QA_Party_Debtor at rate 1000 (above the
// item's M.R.P., refused live for QA_Item_Exempt) and asserted a total of 1,170 it assumed.
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_CSAL_064_<time>); goods value 1000 =
// QA_Item_Exempt 20 x 50 (0% GST, lib/outstandingSteps.itemLine, live-verified); freight 50 on the first ledger of the
// 'Select Expense' list whose name contains 'Freight' (the sheet: "a Freight ledger (e.g. 'Freight')").
// Data notes: company QA GST Billing General. The freight row is the bill footer's additional-ledger row (Tab, then
// Spacebar -> 'Select Expense', as the old script and purchaseSteps.additionalLedger). Report > Ledger is read as the
// change of the ledgers' closing balances in Ledger Master (Alt+L) before / after the bill (QUESTION below).
// Destructive: saves one sale bill, only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const GOODS = 1000;
const FREIGHT = 50;
const signed = (s: string) => os.num(s) * (/Cr/i.test(s) ? -1 : 1);

test('Freight charge on a sale bill posts its own ledger line in the voucher → new debtor → goods 1,000 + Freight 50 → save → Freight ledger + 50.00 for the bill → party debited the full invoice total',
  { tag: ['@TC_CSAL_064', '@p1', '@accounting', '@charges'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_064', createsData: true });
  const party = os.freshName('QA_Party_CSAL_064');
  let freight = '';
  let fr0 = 0;
  let invoice = 0;
  let bill = '';

  await test.step('Precondition: note the closing balance of the Freight ledger offered in Select Expense', async () => {
    await app.useCompany(os.COMPANY);
    await os.newSaleBill(app);
    await os.createParty(app, party);
    await os.itemLine(app, os.RATE);
    await app.press('Tab', { note: 'Tab: to the additional ledgers' });
    await app.sleep(1.5);
    await app.press('Space', { note: 'Spacebar: expense ledgers' });
    await app.waitText('Select Expense');
    await app.sleep(1);
    const cell = app.page.locator('xpath=(//ngb-modal-window//div[@col-id][contains(translate(normalize-space(),"FREIGHT","freight"),"freight")])[1]');
    freight = ((await cell.innerText().catch(() => '')) || '').trim();
    expect(freight, 'a Freight ledger is offered in Select Expense').toBeTruthy();
    await os.leave(app);   // the bill that only showed the list is left unsaved (the party stays, new and without bills)
    fr0 = signed(await om.ledgerBalance(app, freight));
    await app.note(`${freight} before: ${fr0}`);
  });

  await test.step('1. Open Sale > Bill > + (Create), select QA_Party_Debtor', async () => {
    await os.newSaleBill(app);
    await os.pickParty(app, party);
    await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  });

  await test.step('2. Add items so that Goods Value = 1000 (e.g. Qty 1 Rate 1000)', async () => {
    await os.itemLine(app, GOODS);   // 20 x 50, Invoice Value 1,000.00 checked
    bill = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  });

  await test.step('3. Go to the additional ledgers / expense grid, pick the Freight ledger and type 50', async () => {
    await app.press('Tab', { note: 'Tab: to the additional ledgers' });
    await app.sleep(1.5);
    await app.press('Space', { note: 'Spacebar: expense ledgers' });
    await app.waitText('Select Expense');
    await app.sleep(1);
    await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', freight, { optional: true, insideModal: true, note: `Search ${freight}` });
    await app.sleep(1.5);
    await app.click(`xpath=(//ngb-modal-window//div[@col-id][normalize-space()="${freight}"])[1]`, { insideModal: true, note: freight });
    await app.press('Enter');
    await app.sleep(1.5);
    await app.press('Enter', { note: '% empty' });
    await app.sleep(1);
    await app.press('Control+A');
    for (const ch of String(FREIGHT)) await app.press(ch, { note: `Freight ${FREIGHT}` });
    await app.press('Enter');
    await app.sleep(2);
  });

  await test.step('4. Press F10 to save; note the bill number and invoice total', async () => {
    invoice = os.num(await app.page.locator('xpath=(//div[contains(@class,"bill-value-text")])[1]').innerText());
    await app.note(`Bill ${bill}: invoice total ${invoice}`);
    // QUESTION: whether GST is charged on the freight is not known: the total must hold the goods and the freight at least
    expect(invoice, 'invoice total = items + tax (0%) + 50 freight (+ any tax on the freight)').toBeGreaterThanOrEqual(GOODS + FREIGHT);
    await os.saveBill(app);
  });

  await test.step('5. Open Report > Ledger, select the Freight ledger, date = today', async () => {
    // QUESTION: the rows of Report > Ledger are not recorded; the Freight ledger's closing balance (Ledger Master) is
    // compared with the one noted before the bill: this bill must move it by exactly its own freight line
    const fr1 = signed(await om.ledgerBalance(app, freight));
    expect(Math.round((fr0 - fr1) * 100) / 100, `${freight} shows a line of 50.00 (Cr) for this bill: freight is not merged into Sales`).toBe(FREIGHT);
  });

  await test.step('6. Open Report > Ledger for QA_Party_Debtor, date = today', async () => {
    // the party is new: its whole balance is this bill
    const bal = await om.ledgerBalance(app, party);
    expect(signed(bal), 'party ledger debit for the bill = full invoice total').toBe(invoice);
    expect(bal, 'the party is debited (Dr)').toMatch(/Dr/i);
  });

  await os.home(app);
});
