// FE_OS_039: Outstanding of a credit bill includes the round-off amount   (P2; was TC_CSAL_060)
// Expected: Bill Amount 101.00 and Balance 101 for the bill; ledger debit 101.00
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding". Module: accounting (Outstanding)
// Company QA GST Billing General (the sheet names no company); Control Room 'Round off Required in Sale?' = Auto (QA
// baseline Auto; put back after the test if it was changed).
// Data fix: the sheet's QA_Party_Debtor / QA_Item_GST12 are replaced by a NEW Bill-By-Bill debtor per run (so the
// ledger shows only this bill) and QA_Item_Exempt (0% GST, as FE_OS_001-020) at 2 x 50.30 = 100.60, so the bill
// value before round off is exactly the sheet's 100.60 (rate 50.30 is below the M.R.P. 60).
// Ledger debit: closing balance of the party in the Ledger Master list (Alt+L), as reports/TC_CACC_012.
// TODO live: rate 50.30 accepted for QA_Item_Exempt (a rate above the sale rate may ask a question).
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";
import * as om from "../../lib/outstandingMoreSteps";

test('Outstanding includes the round off → Round off Required in Sale? = Auto → new debtor → Sale Bill QA_Item_Exempt 2 x 50.30 = 100.60 → Save → rounded 101.00 → Outstanding: Bill Amount 101, Balance 101 → ledger 101.00 Dr',
  { tag: ['@FE_OS_039', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_039', createsData: true });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Round off Required in Sale? = Auto');
  const party = os.freshName('QA_Party_OS_039');

  // 1. Sale > Bill -> party -> items giving 100.60 -> Save
  await os.newSaleBill(app);
  await os.createParty(app, party);
  await os.itemLine(app, 100);                     // QA_Item_Exempt 2 x 50
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="salePurchaseRate"])[1]', { note: 'Rate cell of line 1' });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', '50.30', { note: 'Rate 50.30 (2 x 50.30 = 100.60)' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(2);
  // Live 14-Dec-2026: the bill form shows 'Invoice Value : 100.60' before the save (no round-off line yet); the
  // rounding to 101.00 is checked where the case asks for it: the Outstanding row and the ledger.
  const foot = await app.page.locator('xpath=//*[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/..').first().innerText();
  await app.note('Invoice Value on the form before the save: ' + foot.split(':').pop()?.trim());
  const bill = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  await os.saveBill(app);

  // 2. Party wise Outstanding
  const r = await os.outstanding(app, party, 'FE_OS_039');
  const row = r.rows.find((x) => x.BillNo === bill);
  expect(row, 'the bill is outstanding').toBeTruthy();
  expect(row!.BillAmt, 'Bill Amount 101.00').toBe(101);
  expect(row!.Outstanding, 'Balance 101').toBe(101);

  // ledger debit 101.00
  const led = await om.ledgerBalance(app, party);
  expect(os.num(led), 'ledger 101.00').toBe(101);
  expect(led, 'ledger Dr').toContain('Dr');
});
