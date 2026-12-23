// TC_SALE_024: Multi store
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-058 (Ajay row 58)
//   - Group: Stock effect
//   - Manual steps: create multiple stores->specify the store in bill->add items from the store
//   - Needs: any trade
//   - Data: store QA_Store_2 with stock of QA_Item_GST5 (batch QAS2, made by a sale return in that store; each run uses 1, 2 left on 2026-11-19)
//   - Settings: Multi Store = Yes
// Expected:
//   - items from the store should show and stock should deduct from there
// Destructive: yes
// spec-hash: 20a830332f952146
import { test, expect } from '../../lib/fixtures';

test('Multi store → in QA Pharma Distribution → set Multi Store = Yes → save → items from the store should show and stock should deduct from there', { tag: ['@TC_SALE_024', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_024', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Multi Store = Yes'] });
  // Precondition: Multi Store = Yes
  await app.ensureSetting('Multi Store = Yes', { optionalEnv: true });
  await app.ensureSetting('Multi Store = Yes');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Shortcut: new Sale Bill
  await app.press('Alt+N');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Bill starts in Main Store
  await app.assertValue('[formcontrolname="tmp_StoreName"]', 'Main Store');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type the item
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('5');
  await app.sleep(2.5);
  // Main Store stock of QA_Item_GST5
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST5"]]//div[@col-id="Opening"]', 'main0', { note: 'Main Store stock of QA_Item_GST5' });
  // Close the item list
  await app.press('Escape');
  await app.sleep(1);
  // Store field
  await app.click('[formcontrolname="tmp_StoreName"]');
  // Space opens Select Store
  await app.press('Space', { note: 'Space opens Select Store' });
  await app.waitText('Select Store');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Store_2"]', { insideModal: true });
  await app.press('Enter');
  await app.waitText('Are you sure you want to change Store');
  // Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  // Bill now in QA_Store_2
  await app.assertValue('[formcontrolname="tmp_StoreName"]', 'QA_Store_2');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type the item
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('5');
  await app.sleep(2.5);
  // QA_Store_2 stock before the sale
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST5"]]//div[@col-id="Opening"]', 's2', { note: 'QA_Store_2 stock before the sale' });
  // Take the item
  await app.press('Enter');
  // Batch window of QA_Store_2
  await app.waitText('Closing Qty.', { note: 'Batch window of QA_Store_2' });
  // Only the QA_Store_2 batch QAS2 is offered
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id="batchName"][normalize-space()="QAS2"]', { note: 'Only the QA_Store_2 batch QAS2 is offered' });
  // Main Store batch QAB5 is not offered
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@col-id="batchName"][normalize-space()="QAB5"]', { note: 'Main Store batch QAB5 is not offered' });
  await app.screenshot('TC_SALE_024_batches');
  // Take QAS2
  await app.press('Enter');
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  // Quantity 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAS2")]');
  // Save
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Saved: print popup
  await app.waitText('Format');
  // Close print popup
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(4);
  // Next bill opens
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="tmp_StoreName"]', 'Main Store');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type the item
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('5');
  await app.sleep(2.5);
  // Main Store stock unchanged: the sale was taken from QA_Store_2
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST5"]]//div[@col-id="Opening"]', '{ctx.main0}', { note: 'Main Store stock unchanged: the sale was taken from QA_Store_2' });
  // Close the item list
  await app.press('Escape');
  await app.sleep(1);
  // Store field
  await app.click('[formcontrolname="tmp_StoreName"]');
  // Space opens Select Store
  await app.press('Space', { note: 'Space opens Select Store' });
  await app.waitText('Select Store');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Store_2"]', { insideModal: true });
  await app.press('Enter');
  await app.waitText('Are you sure you want to change Store');
  // Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  // Bill now in QA_Store_2
  await app.assertValue('[formcontrolname="tmp_StoreName"]', 'QA_Store_2');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type the item
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('5');
  await app.sleep(2.5);
  // QA_Store_2 stock is 1 lower: the sale was deducted there
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST5"]]//div[@col-id="Opening"]', '{ctx.s2-1}', { note: 'QA_Store_2 stock is 1 lower: the sale was deducted there' });
  await app.screenshot('TC_SALE_024_after_save');
  // Close the item list
  await app.press('Escape');
  await app.sleep(1);
  await app.sleep(1);
  // Close button of the bill
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { insideModal: true });
  await app.sleep(1.5);
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
});
