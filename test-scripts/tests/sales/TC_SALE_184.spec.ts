// TC_SALE_184: Duplicate save
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-168 (Ajay row 168)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: Enter bill → click save multiple times quickly
//   - Needs: any trade
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - Only one bill should be created
// Destructive: yes
// spec-hash: f08a980842898ad2
import { test, expect } from '../../lib/fixtures';

test('Duplicate save → in QA Garment → open Sale Bill → save → Only one bill should be created', { tag: ['@TC_SALE_184', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_184', verifiedOn: '2026-11-18', createsData: true });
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
  await app.waitText('QA_Item_GST5');
  // Pick QA_Item_GST5 (rate 50)
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true, note: 'Pick QA_Item_GST5 (rate 50)' });
  // Quantity 13
  await app.press('1', { target: '#txt-quantity-0' });
  await app.press('3', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Line amount 13 x 50 = 650
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"650.00")]');
  // Save - pressed three times in a row
  await app.press('F10');
  await app.press('F10');
  await app.press('F10');
  // The bill is saved once and the Print window opens
  await app.waitText('Select Format');
  // Close the Print window
  await app.press('Escape');
  // Sale bill list
  await app.press('Alt+M');
  await app.waitText('Transaction data will be loss');
  // Leave the new empty bill
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('GST Invoice List');
  // The saved bill (650.00) is the last row
  await app.assertVisible('xpath=(//div[@row-index]//div[@col-id="totaliteminvoice"])[last()][contains(.,"650.00")]');
  // Only one bill: the row before it is not another 650.00 bill
  await app.assertNotVisible('xpath=(//div[@row-index]//div[@col-id="totaliteminvoice" and normalize-space(.)!=""])[last()-1][contains(.,"650.00")]');
  await app.screenshot('TC_SALE_184');
  // Clean-up: row menu of the bill this test created
  await app.click('xpath=(//div[@row-index]//div[@col-id="1"])[last()]//button[3]');
  await app.click('xpath=(//*[contains(@class,"dropdown-item") and normalize-space(.)="Delete"])[last()]');
  await app.waitText('Do you want to delete this');
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('GST Invoice List');
  // Test bill removed so the next run starts clean
  await app.assertNotVisible('xpath=//div[@col-id="totaliteminvoice" and contains(.,"650.00")]');
});
