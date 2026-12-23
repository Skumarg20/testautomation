// TC_CHEM_050: Create a Brk/Exp Receive from a customer for an expired batch
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: BRK/EXP Receive = Yes
//   - Data: customer QA_PARTY; QA_BATCH_ITEM batch QA_B_EXP sold to QA_PARTY earlier
//   - Manual steps: Sale > Brk/Exp Receive (+) -> date -> Select Party QA_PARTY -> Party No. 'QA114' -> Invoice Date -> item QA_BATCH_ITEM batch QA_B_EXP qty 2 -> Save
//   - KB: careportal:303404 (Brk/Exp Receive: customer returns damaged or expired products; fields Date, Party, Party No., Invoice Date)
// Expected:
//   - Entry saved; it is listed in the Brk/Exp Receive list; customer is credited with the amount
//   - Expired batch accepted without the expiry block (09-inventory-barcode-batch-serial.md 2.4)
// Sources: careportal:303404 (from the case); backend/knowledge/sale.yaml sale_tabs; TC_053 (QA_B_EXP batch exists)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Brk/Exp Receive for an expired batch → QA Pharma Distribution (BRK/EXP Receive = Yes) → Sale > Brk/Exp Receive → party → Party No. QA114 → QA_BATCH_ITEM batch QA_B_EXP qty 2 → save → listed, no expiry block', { tag: ['@TC_CHEM_050', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'The Brk/Exp Receive screen has no screen key and was never recorded (menu link, Party No. / Invoice Date fields, save message); QA_B_EXP was never sold to a QA party, which the case needs');
  app.meta({ id: 'TC_CHEM_050', createsData: false });
  // Open the QA test company QA Pharma Distribution (the library puts it back to its baseline first)
  await app.useCompany('QA Pharma Distribution');
  // Control Room: BRK/EXP Receive = Yes for this test (menu Sale > Brk/Exp Receive; put back after it)
  await app.ensureSetting('BRK/EXP Receive = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Side menu: Sale (TC_CSAL_092 pattern)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  // Not established (see the fixme reason):
  //   click Sale > Brk/Exp Receive, Create
  //   party QA_Party_Debtor, Party No. QA114, Invoice Date
  //   QA_BATCH_ITEM batch QA_B_EXP qty 2 (no "Expired!" block, 09-inventory 2.4)
  //   save; entry listed in the Brk/Exp Receive list; party credited
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
});
