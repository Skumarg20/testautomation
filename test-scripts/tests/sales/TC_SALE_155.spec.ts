// TC_SALE_155: After creating sale bill , click on save as draft(Make sure enable the settings for draft) and check if bill save is successfully or not.
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-028 (Sale checklist row 28)
//   - Group: GST and tax
//   - Needs: changes tenant settings, xdist group
//   - Setting: none needed; the Save As Draft button is always on the sale bill in this company
//   - Data: QA_Item_GST12 (S.Rate 100); the steps save one draft of 300.00 for Cash Account and delete it at the end
// Expected:
//   - Save As Draft on a sale bill shows 'Bill Saved In Draft Sucessfully', the bill is not numbered/saved as a sale, and it appears under Sale > Draft (Bill Date, Party, Type Sale Bill, Amount)
// Destructive: yes
// spec-hash: e9ccaea2c83538dd
import { test, expect } from '../../lib/fixtures';

test('After creating sale bill , click on save as draft(Make sure enable the settings… → in QA Billing General → open Sale Bill → Save As Draft on a sale bill shows \'Bill Saved In Draft Sucessfully\'…', { tag: ['@TC_SALE_155', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_155', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Billing General');
  // New sale bill (party Cash Account by default)
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // First Product cell; opens Select Item
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { note: 'First Product cell; opens Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.clickText('QA_Item_GST12', { insideModal: true });
  await app.press('Enter');
  // Qty 3
  await app.press('3', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Rate 100 (from master)
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  // Line done; cursor on the next row
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Invoice value 300.00
  await app.assertVisible('xpath=//*[contains(@class,"bill-value-text") and contains(.,"300.00")]');
  // Leave the grid (click the Bill No. label)
  await app.clickText('Bill No.');
  // Save As Draft
  await app.click('xpath=//button[starts-with(@id,"btnDraft")]');
  // App: Bill Saved In Draft Sucessfully
  await app.waitText('Bill Saved In Draft');
  await app.screenshot('TC_SALE_155_saved');
  // Back to the dashboard
  await app.press('Alt+H');
  // Leave the empty bill (Transaction data will be loss? Yes)
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  // Sale > Draft (direct link; the sidebar opens collapsed or expanded at random)
  await app.goto('/sale/draft');
  await app.waitText('Drafts');
  await app.sleep(2);
  // Draft: Cash Account, Sale Bill, 300.00
  await app.assertVisible('xpath=//div[@row-index][.//div[contains(.,"Sale Bill")]][.//div[contains(.,"300.00")]]');
  await app.screenshot('TC_SALE_155');
  // Clean up: delete the draft
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="status_name"]//button[contains(@class,"del")]');
  await app.waitText('delete hold bill');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  // Draft deleted; Drafts list empty
  await app.assertNotVisible('xpath=//div[@row-index][.//div[contains(.,"300.00")]]');
});
