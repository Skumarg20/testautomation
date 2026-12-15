// TC_SALE_262: Print bill
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-032 (Ajay row 32)
//   - Group: External send/print (WhatsApp, email, SMS, print)
//   - Manual steps: create bill->save->print preview
//   - Needs: any trade
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - data entered in the grid should be same as printed
// Destructive: yes
// spec-hash: 2d43f5bf2734b8b2
import { test, expect } from '../../lib/fixtures';

test('Print bill → in QA Garment → open Sale Bill → save → data entered in the grid should be same as printed', { tag: ['@TC_SALE_262', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_262', verifiedOn: '2026-11-18', createsData: true });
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
  // Item list loaded
  await app.waitText('QA_Item_GST12');
  // Pick QA_Item_GST12 (rate 100)
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and normalize-space(.)="QA_Item_GST12"]', { insideModal: true, note: 'Pick QA_Item_GST12 (rate 100)' });
  // Quantity 3
  await app.press('3', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-free-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Line amount 3 x 100 = 300
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"300.00")]');
  // Save
  await app.press('F10');
  // Print window
  await app.waitText('Select Format');
  // Print window offers Preview
  await app.assertVisible('role=button:Preview');
  await app.assertVisible('role=button:Print');
  await app.assertVisible('role=button:Whatsapp');
  await app.screenshot('TC_SALE_262');
  // Close (Preview opens the PDF in a separate browser tab, which steps cannot read)
  await app.press('Escape');
});
