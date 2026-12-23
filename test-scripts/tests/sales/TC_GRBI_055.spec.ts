// TC_GRBI_055: Party wise Special Rate beats the ledger Sale Rate and item master rate
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Data: party P1 with ledger Sale Rate = Rate-A; Party wise Special Rate for item X = 40.00; item X Rate-A 45
//   - Manual steps: Sale > Bill -> P1 -> item X
//   - KB: Sale_Bill_1.0.0.xls#3 Conditions (Rate: special rate first, else item master); ledger-and-account-masters.md 4.1 (Party Wise Special Rate window)
// Expected:
//   - Rate = 40.00; for another party the rate is 45.00
// Sources: Sale_Bill_1.0.0.xls#3, ledger-and-account-masters.md 4.1 (from the case); TC_058
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Party special rate beats ledger and item rate → party special rate of QA_Item_GST12 = 40.00 → sale bill for that party → Rate 40.00 → another party → item rate', { tag: ['@TC_GRBI_055', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'The Rate column of the Party Wise Special Rate grid was never recorded (TC_058 recorded only Disc. % / Disc2 / Volume Disc. cells: txt-Discount1-, txt-Discount2-, txt-VDisc-)');
  app.meta({ id: 'TC_GRBI_055', createsData: false });
  // Open the QA test company QA GST Chemist (the library puts it back to its baseline first)
  await app.useCompany('QA GST Chemist');
  // Control Room: Party Wise Special Discount = Yes for this test (applies the party special rate in the bill (TC_058); put back after it)
  await app.ensureSetting('Party Wise Special Discount = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Not established (see the fixme reason):
  //   Alt+l, QA_Party_Debtor Edit, Others tab, #btnSpec (TC_058): QA_Item_GST12 rate 40
  //   bill QA_Party_Debtor: rate 40.00
  //   bill another party: item master rate
  //   put the special rate back to 0
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
});
