// TC_SALE_032: Store-wise stock deduction
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-125 (Ajay row 125)
//   - Group: Stock effect
//   - Manual steps: Create bill from Store A
//   - Needs: any trade
// Expected:
//   - Only Store A stock should reduce
// Destructive: yes
// spec-hash: fdfd3c1cac5b3e41
import { test, expect } from '../../lib/fixtures';

test('Store-wise stock deduction → in QA GST Computer Hardware → set Multi Store = Yes → save → Only Store A stock should reduce', { tag: ['@TC_SALE_032', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_032', createsData: true });
  await app.useCompany('QA GST Computer Hardware');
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
  // Party QA_Party_Debtor
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Bill in Main Store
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
  await app.press('1');
  await app.press('2');
  await app.sleep(2.5);
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="Opening"]', 'main0');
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
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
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
  await app.press('1');
  await app.press('2');
  await app.sleep(2.5);
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="Opening"]', 's20');
  // Close the item list
  await app.press('Escape');
  await app.sleep(1);
  // Close the bill
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { insideModal: true });
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(3);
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
  // Party QA_Party_Debtor
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Store = Main Store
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
  await app.press('1');
  await app.press('2');
  await app.sleep(2.5);
  // Take the item
  await app.press('Enter');
  await app.sleep(2);
  // Take the first batch if a batch window opened
  await app.press('Enter', { ifText: 'Closing Qty.', note: 'Take the first batch if a batch window opened' });
  await app.sleep(1.5);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  // Qty 2
  await app.press('2');
  await app.press('Enter');
  await app.sleep(1);
  // Rate
  await app.press('Enter');
  await app.sleep(1);
  // Disc %: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Save
  await app.press('F10');
  await app.sleep(2);
  // Mode Of Payment SAVE, if it shows
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { optional: true, insideModal: true });
  // Saved: print window
  await app.waitText('Select Format');
  // Close print popup
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(4);
  // Next bill opens
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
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
  await app.press('1');
  await app.press('2');
  await app.sleep(2.5);
  // Main Store stock reduced by 2
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="Opening"]', '{ctx.main0-2}', { note: 'Main Store stock reduced by 2' });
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
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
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
  await app.press('1');
  await app.press('2');
  await app.sleep(2.5);
  // QA_Store_2 stock unchanged
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="Opening"]', '{ctx.s20}', { note: 'QA_Store_2 stock unchanged' });
  await app.screenshot('TC_SALE_032');
  await app.cleanup(async () => {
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
