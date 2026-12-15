// TC_SALE_319: Check if each branch of the store is billing correctly
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-040 (Sale checklist row 40)
//   - Group: Multi store and unit
//   - Needs: any trade
//   - Setting: Multi Store = Yes (asserted)
//   - Data: QA_Store_2 with QA_Item_GST5 stock (restock purchase QA-RS1, 20 pcs, batch QAS2B); Main Store stock of QA_Item_GST5
// Expected:
//   - Each store (branch) bills from its own stock: a bill in QA_Store_2 lowers only QA_Store_2 stock and a bill in Main Store lowers only Main Store stock
// Destructive: yes
// spec-hash: d42c56ecbece4bab
import { test, expect } from '../../lib/fixtures';

test('Check if each branch of the store is billing correctly → in QA Pharma Distribution → set Multi Store = Yes → save → Each store (branch) bills from its own stock: a bill in QA_Store_2 lo…', { tag: ['@TC_SALE_319', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_319', verifiedOn: '2026-11-20', createsData: true });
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
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST5"]]//div[@col-id="Opening"]', 'm0', { note: 'Main Store stock of QA_Item_GST5' });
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
  // QA_Store_2 stock of QA_Item_GST5
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST5"]]//div[@col-id="Opening"]', 's0', { note: 'QA_Store_2 stock of QA_Item_GST5' });
  // Take the item
  await app.press('Enter');
  // Batch window (QA_Store_2)
  await app.waitText('Closing Qty.', { note: 'Batch window (QA_Store_2)' });
  await app.sleep(1);
  // Take the first batch
  await app.press('Enter', { note: 'Take the first batch' });
  await app.sleep(1.5);
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  // Quantity 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1.5);
  // Save
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Mode Of Payment: SAVE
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
  // New bill starts in Main Store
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
  // Main Store stock unchanged after the QA_Store_2 bill
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST5"]]//div[@col-id="Opening"]', '{ctx.m0}', { note: 'Main Store stock unchanged after the QA_Store_2 bill' });
  // Take the item
  await app.press('Enter');
  // Batch window (Main Store)
  await app.waitText('Closing Qty.', { note: 'Batch window (Main Store)' });
  await app.sleep(1);
  // Take the first batch
  await app.press('Enter', { note: 'Take the first batch' });
  await app.sleep(1.5);
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  // Quantity 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1.5);
  // Save
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Mode Of Payment: SAVE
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
  // New bill starts in Main Store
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
  // Main Store stock 1 lower after the Main Store bill
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST5"]]//div[@col-id="Opening"]', '{ctx.m0-1}', { note: 'Main Store stock 1 lower after the Main Store bill' });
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
  // QA_Store_2 stock 1 lower (only its own bill)
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST5"]]//div[@col-id="Opening"]', '{ctx.s0-1}', { note: 'QA_Store_2 stock 1 lower (only its own bill)' });
  await app.screenshot('TC_SALE_319');
  await app.cleanup(async () => {
    // Close the item list
    await app.press('Escape');
    await app.sleep(1);
    // Leave the bill (Esc)
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2.5);
    // Close the party list of the next bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill, if still open
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
