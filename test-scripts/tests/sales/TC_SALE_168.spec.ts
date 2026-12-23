// TC_SALE_168: Delete bill
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-036 (Ajay row 36)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: create bill->open bill list->delete the created bill
//   - Needs: any trade
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - bill deletion toaster should appear, and bill should disappear form the list
// Destructive: yes
// spec-hash: 1535ce753b60ed97
import { test, expect } from '../../lib/fixtures';

test('Delete bill → in QA Garment → open Sale Bill → save → bill deletion toaster should appear, and bill should disappear form t…', { tag: ['@TC_SALE_168', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_168', verifiedOn: '2026-11-18', createsData: true });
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
  // Pick QA_Item_GST5
  await app.click('xpath=//div[@role="gridcell" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true, note: 'Pick QA_Item_GST5' });
  // Quantity 7
  await app.press('7');
  await app.press('Enter');
  // Line amount 7 x 50 = 350
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"350.00")]');
  await app.saveForm();
  // Sale bill list
  await app.press('Alt+M');
  await app.waitText('Transaction data will be loss');
  // Leave the new empty bill
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('GST Invoice List');
  // The new bill (350.00) is the last row of the list
  await app.assertVisible('xpath=(//div[@row-index]//div[@col-id="totaliteminvoice"])[last()][contains(.,"350.00")]');
  // Row menu (three dots)
  await app.click('xpath=(//div[@row-index]//div[@col-id="1"])[last()]//button[3]');
  // Delete (in the menu of the last row)
  await app.click('xpath=(//*[contains(@class,"dropdown-item") and normalize-space(.)="Delete"])[last()]');
  await app.waitText('Do you want to delete this');
  // Confirm Yes
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('GST Invoice List');
  // The deleted bill is gone from the list
  await app.assertNotVisible('xpath=//div[@col-id="totaliteminvoice" and contains(.,"350.00")]');
  await app.screenshot('TC_SALE_168');
});
