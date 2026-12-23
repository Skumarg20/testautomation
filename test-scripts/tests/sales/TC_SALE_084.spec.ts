// TC_SALE_084: Bill discount
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-016 (Ajay row 16)
//   - Group: Discount and scheme
//   - Manual steps: add item-> apply bill discount 1
//   - Needs: any trade
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
//   - Setting: Control Room > Ask Bill Discount & Item Discount on Billing > Bill Discount (Sale) ticked (no step action exists for this card; set once by hand)
// Expected:
//   - invoice should calculate correctly
// Destructive: yes
// spec-hash: bc28a43c21bf95be
import { test, expect } from '../../lib/fixtures';

test('Bill discount → in QA Garment → open Sale Bill → save → invoice should calculate correctly', { tag: ['@TC_SALE_084', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_084', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // New bill is ready (Cash Account default party)
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  // Pick QA_Item_GST12
  await app.click('xpath=//div[@role="gridcell" and normalize-space(.)="QA_Item_GST12"]', { insideModal: true, note: 'Pick QA_Item_GST12' });
  // Quantity 2
  await app.press('2', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Line amount 2 x 100 = 200
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"200.00")]');
  // Bill discount 10 %
  await app.setBillDiscount('10');
  // 200 - 10 % = 180
  await app.expectTotal('total_disc=20, invoice_value=180');
  await app.saveForm();
  // Sale bill list
  await app.press('Alt+M');
  await app.waitText('Transaction data will be loss');
  // Leave the new empty bill
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('GST Invoice List');
  // Saved bill total is 180.00
  await app.assertVisible('xpath=(//div[@row-index]//div[@col-id="totaliteminvoice"])[last()][contains(.,"180.00")]');
  await app.screenshot('TC_SALE_084');
});
