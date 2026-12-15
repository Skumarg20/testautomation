// TC_SALE_126: Create new sale bill with single item
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-002 (Ajay row 2)
//   - Group: GST and tax
//   - Manual steps: open bill-> add single item-> save
//   - Needs: any trade
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - Bill should be created successfully
// Destructive: yes
// spec-hash: de9a3ac4442d5faa
import { test, expect } from '../../lib/fixtures';

test('Create new sale bill with single item → in QA Garment → open Sale Bill → save → Bill should be created successfully', { tag: ['@TC_SALE_126', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_126', verifiedOn: '2026-11-18', createsData: true });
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
  await app.assertVisible('xpath=(//div[@row-index]//div[@col-id="tmp_LedgerName"])[last()][contains(.,"Cash Account")]');
  await app.screenshot('TC_SALE_126');
});
