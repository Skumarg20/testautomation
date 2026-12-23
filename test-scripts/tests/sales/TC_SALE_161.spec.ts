// TC_SALE_161: Modify bill by changing item
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-020 (Ajay row 20)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: create bill->modify item to another->save
//   - Needs: any trade
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - item should be updated along with invoice
// Destructive: yes
// spec-hash: 4072de50eb25fc3a
import { test, expect } from '../../lib/fixtures';

test('Modify bill by changing item → in QA Garment → open Sale Bill → save → item should be updated along with invoice', { tag: ['@TC_SALE_161', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_161', verifiedOn: '2026-11-18', createsData: true });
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
  await app.press('2');
  await app.press('Enter');
  // Line amount 2 x 100 = 200
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"200.00")]');
  // Save the bill (F10)
  await app.saveForm();
  // Saved: a new empty bill opened
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // The new bill has no lines
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item")]');
  // Sale bill list
  await app.press('Alt+M');
  await app.waitText('Transaction data will be loss');
  // Leave the new empty bill
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('GST Invoice List');
  // The saved bill (200.00) is the last row of the list
  await app.assertVisible('xpath=(//div[@row-index]//div[@col-id="totaliteminvoice"])[last()][contains(.,"200.00")]');
  // Edit the bill (pencil)
  await app.click('xpath=(//div[@row-index]//div[@col-id="1"])[last()]//button[1]');
  await app.waitText('QA_Item_GST12');
  // Product cell of line 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Open the item list to change the item
  await app.press('Space', { note: 'Open the item list to change the item' });
  await app.waitText('Select Item');
  await app.press('G', { target: '#searchItems' });
  // Clear the search so all items show
  await app.press('Backspace', { target: '#searchItems' });
  // Change the item to QA_Item_GST5
  await app.click('xpath=//div[@role="gridcell" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true });
  // Keep quantity 2
  await app.press('Enter');
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  // Amount now 2 x 50 = 100
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"100.00")]');
  // Save the modified bill
  await app.saveForm();
  // Sale bill list
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  // The bill total in the list is now 100.00
  await app.assertVisible('xpath=(//div[@row-index]//div[@col-id="totaliteminvoice"])[last()][contains(.,"100.00")]');
  await app.screenshot('TC_SALE_161');
});
