// TC_GRBI_054: Ledger master 'Sale Rate' (e.g. Rate-C) overrides the Default Billing Rate for that party
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Rate-C enabled in Control Room (CR 19 = T)
//   - Data: party 'Wholesale1' with Sale Rate = Rate-C in ledger master; item M.R.P 50, Rate-A 45, Rate-C 42
//   - Manual steps: Sale > Bill -> party Wholesale1 -> item -> Qty 1
//   - KB: Sale_Bill_1.0.0.xls#3 Conditions (Rate: If Rate-C is selected in Sale Rate field in Ledger Master then Rate-C will be picked); Pos.businesslogic.ts:2125-2128; lookup type 1057 SalesRate
// Expected:
//   - Rate = 42.00 (Rate-C) regardless of CR 4113
// Sources: Sale_Bill_1.0.0.xls#3, Pos.businesslogic.ts:2125 (from the case); TC_068 (Rate-C)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Ledger Sale Rate beats Default Billing Rate → Rate-C on → party with Sale Rate = Rate-C, item Rate-C 42 → sale bill for that party → Rate 42.00', { tag: ['@TC_GRBI_054', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'The ledger master \'Sale Rate\' field was never recorded (no selector in any spec; knowledge lists only its label); party Wholesale1 does not exist');
  app.meta({ id: 'TC_GRBI_054', createsData: false });
  // Open the QA test company QA GST Billing General (the library puts it back to its baseline first)
  await app.useCompany('QA GST Billing General');
  // Control Room: Default Billing Rate = A-Rate for this test (QA baseline; the ledger rate must win over it; put back after it)
  await app.ensureSetting('Default Billing Rate = A-Rate');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Not established (see the fixme reason):
  //   Control Room > Rate Info > Configure: Rate-C required = Yes (TC_068)
  //   item QA_Item_GST12 Rate-C = 42 (TC_068 item edit; narrow the item list first)
  //   ledger QA_Party_Debtor: Sale Rate = Rate-C
  //   sale bill QA_Party_Debtor + QA_Item_GST12 qty 1: rate 42.00
  //   put the item and ledger back
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
});
