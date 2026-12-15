// TC_SALE_140: Round-off calculation
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-096 (Ajay row 96)
//   - Group: GST and tax
//   - Manual steps: Create bill resulting in decimal paise
//   - Needs: any trade
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - Round-off should calculate correctly
// Destructive: yes
// spec-hash: bfa09dd02d0ac60b
import { test, expect } from '../../lib/fixtures';

test('Round-off calculation → in QA Garment → open Sale Bill → save → Round-off should calculate correctly', { tag: ['@TC_SALE_140', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_140', verifiedOn: '2026-11-18', createsData: true });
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
  // Pick QA_Item_GST5 (rate 50)
  await app.click('xpath=//div[@role="gridcell" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true, note: 'Pick QA_Item_GST5 (rate 50)' });
  // Quantity 1
  await app.press('1', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-free-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-discount1-0' });
  await app.press('.', { target: '#txt-discount1-0' });
  // Discount 1.5 % -> 49.25 (paise)
  await app.press('5', { target: '#txt-discount1-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Before save the bill is 49.25
  await app.expectTotal('invoice_value=49.25');
  // Save; Round off Required in Sale = Auto rounds at save
  await app.saveForm();
  // Sale bill list
  await app.press('Alt+M');
  await app.waitText('Transaction data will be loss');
  // Leave the new empty bill
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('GST Invoice List');
  // Saved bill total rounded: 49.25 -> 49.00 (round off -0.25)
  await app.assertVisible('xpath=(//div[@row-index]//div[@col-id="totaliteminvoice"])[last()][contains(.,"49.00")]');
  await app.screenshot('TC_SALE_140');
});
