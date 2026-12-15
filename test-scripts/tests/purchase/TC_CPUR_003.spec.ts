// TC_CPUR_003: Invoice No. without any digit is refused on a purchase bill
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, negative, validation, passed
// Preconditions:
//   - Manual steps: Create purchase bill -> supplier -> Invoice No. 'ABC' (letters only) -> add item -> Save
//   - Open question: re-checked KB (code) - no fixed message found for a supplier bill number without a digit (only MobileBillPurchase/billnovalidate and MobileCommon/CheckBillNo APIs); exact text still unknown.
//   - KB: codekb md sales-purchase/17-purchase-sale-entry-reference.md (Purchase ... take the supplier's bill number. It must contain a digit)
// Expected:
//   - Bill is not saved; the Invoice No. is flagged as invalid because it must contain a digit
// spec-hash: b65bc62a5fe4b2c2
import { test, expect } from '../../lib/fixtures';

test('Invoice No. without any digit is refused on a purchase bill → in QA Mobile Trade → go to /dashboard → save → Bill is not saved; the Invoice No. is flagged as invalid because it m…', { tag: ['@TC_CPUR_003', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_003', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Mobile Trade');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // New Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  // Purchase import prompt (shown sometimes)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1);
  // Invoice No. with letters only
  await app.fill('xpath=//input[starts-with(@id,"txtentryNo")]', 'ABC');
  await app.press('Enter', { target: 'input[id^="txtentryNo"]' });
  // Message: Invoice No. Must Contains Numbers!
  await app.waitText('Invoice No. Must Contains Numbers');
  await app.screenshot('TC_CPUR_003');
  await app.sleep(1);
  // Cursor stays on Invoice No.
  await app.assertVisible('input[id^="txtentryNo"]:focus');
  // The bill cannot go on to the items
  await app.assertNotVisible('#txt-itemLinkID-0:focus');
  // Try to save
  await app.press('F10');
  await app.sleep(2);
  // Nothing is saved
  await app.assertNotVisible('xpath=//*[contains(text(),"Bill Adjustment")]');
  await app.cleanup(async () => {
    // Clean-up: Close the serial window if open
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(3);
    // Close the bill without saving
    await app.closeForm({ optional: true });
    // Yes, exit without saving
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
