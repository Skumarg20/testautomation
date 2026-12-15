// TC_CPUR_058: Manual round off 0.53 added through Additional Details
// Source: Downloads/Ten Points Test Cases (2).xlsx, sheet "14-12-2026" (reviewed; Validated Manual Test Steps applied). Verdict: Review - usable
// Old source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2   Trade: all
// Preconditions (sheet):
//   1. Any QA test company, e.g. QA Billing General
//   2. Supplier QA_Supplier (or QA_Supplier_Reg) and item QA_Item_GST12 (GST 12%)
//   3. Control Room 'Round Off Required in Purchase?' = No (the bill keeps paise before the manual round off)
//   4. The default 'Round Off' ledger;  5. Add / Modify rights on Purchase > Bill
// Expected (sheet):
//   1. Additional Details shows a Round Off row of 0.53
//   2. Invoice Value changes from 1,063.47 to 1,064.00 before saving
//   3. After save the list Amount and the reopened bill both show 1,064.00 and the Round Off row still shows 0.53
// Notes: 1,063.47 = 949.53 + 12% GST -> QA GST Billing General. Invoice No. QA-CPUR-058-<run>; deleted in clean-up.
import { test } from '../../lib/fixtures';
import * as pur from '../../lib/purchaseSteps';

const roundOffRow = 'xpath=//div[@role="row"][.//div[@col-id="ledgerLinkID"][contains(.,"Round Off")]][contains(.,"0.53")]';

test('Manual round off 0.53 in Additional Details → QA GST Billing General → Round off Required in Purchase? = No → Alt+P → QA_Supplier → Start Manual Entry → Invoice No. QA-CPUR-058 → QA_Item_GST12 Qty 1, Rate 949.53 → Invoice Value 1,063.47 → Tab → Spacebar → Round Off → 0.53 → Invoice Value 1,064.00 → F10, Bill Value, Bill Adjustment Save → Purchase Bill List: Date Filter, search → Amount 1,064.00 → Enter on the bill → Round Off 0.53, Invoice Value 1,064.00', { tag: ['@TC_CPUR_058', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_058', createsData: true });
  // Step 1: open the QA company (GST twin of QA Billing General)
  await app.useCompany('QA GST Billing General');
  // Precondition 3 (put back after the test)
  await app.ensureSetting('Round off Required in Purchase? = No');
  // Step 2: Alt+P -> new Purchase Bill
  await pur.home(app);
  await app.press('Alt+p', { note: 'Alt+P: new Purchase Bill' });
  await app.waitText('Select Party');
  await app.sleep(2);
  // Steps 3-4: QA_Supplier, Enter; 'Start Manual Entry'
  await pur.pickPartyOr(app, 'QA_Supplier', 'QA_Supplier_Reg');
  // Step 5: Invoice No. new, Enter; Enter keeps Invoice Date = today
  await pur.billHeader(app, 'QA-CPUR-058-{now}');
  // Steps 6-7: QA_Item_GST12, Qty 1, Rate 949.53 -> Invoice Value 1,063.47
  await pur.itemLine(app, 0, 'QA_Item_GST12', 1, 0, '949.53');
  await app.assertVisible(pur.invoiceValue('1,063.47'), { note: 'Invoice Value 1,063.47' });
  // Step 8: Tab until 'Additional Details'
  await app.press('Tab', { note: 'Tab: Additional Details' });
  await app.sleep(1.5);
  // Steps 9-10: Spacebar -> 'Round Off' -> Enter -> Amount 0.53 -> Enter
  await pur.additionalLedger(app, 2, 'Round Off', { amount: '0.53' });
  // Expected 1: Round Off row 0.53.  Step 11 / Expected 2: Invoice Value 1,064.00
  await app.assertVisible(roundOffRow, { note: 'Additional Details: Round Off 0.53' });
  await app.assertVisible(pur.invoiceValue('1,064.00'), { note: 'Invoice Value 1,063.47 -> 1,064.00' });
  await app.screenshot('TC_CPUR_058_bill');
  // Steps 12-13: F10 / End, Bill Value confirmation, Bill Adjustment Save (New Ref), Proceed if asked
  await pur.savePurchaseBill(app);
  await app.assertText('Purchase Bill saved successfully!');
  await pur.leaveBill(app);
  // Steps 14-16: Purchase Bill List -> Date Filter -> Apply -> search the Invoice No.
  await pur.findBill(app, 'QA-CPUR-058-{now}');
  // Expected 3: list Amount 1,064.00
  await app.assertVisible(`${pur.billRow('QA-CPUR-058-{now}')}[contains(.,"1,064.00")]`, { note: 'List Amount 1,064.00' });
  // Step 17: Enter on the bill -> Additional Details and Invoice Value
  await pur.openBill(app, 'QA-CPUR-058-{now}');
  await app.assertVisible(roundOffRow, { note: 'Reopened bill: Round Off 0.53' });
  await app.assertVisible(pur.invoiceValue('1,064.00'), { note: 'Reopened bill: Invoice Value 1,064.00' });
  await app.screenshot('TC_CPUR_058');

  await app.cleanup(async () => {
    await pur.deleteBill(app, 'QA-CPUR-058-{now}');
  });
});
