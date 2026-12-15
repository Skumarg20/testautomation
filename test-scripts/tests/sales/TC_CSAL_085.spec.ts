// TC_CSAL_085: Saving a Sale Order shows an order message, not 'sale bill saved' (MBC-12524)
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, sale-order, regression, passed
// Preconditions:
//   - Manual steps: save a QA_ sale order
//   - KB: jira:MBC-12524 (order save showed 'sale bill save successfully'); 02-frontend-architecture.md#2-9 ('Sale Bill saved successfully!' only), Bills/savesaleOrder API (re-checked)
//   - Open question: re-checked KB - only the sale bill texts ('Sale Bill saved successfully!' / 'updated successfully!') are documented; the Sale Order success text is not.
//   - Data: QA_Party_085 (created for order cases), QA_Item_Z045
// Expected:
//   - Success message refers to the Sale Order
// Destructive: yes
// spec-hash: 5fde49af98fac041
import { test, expect } from '../../lib/fixtures';

test('Saving a Sale Order shows an order message, not \'sale bill saved\' (MBC-12524) → in QA Computer Hardware → set Sale Order = Yes → pick QA_Item_Z045 → save → Success message refers to the Sale Order', { tag: ['@TC_CSAL_085', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_085', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Computer Hardware');
  await app.press('Alt+H');
  await app.sleep(3);
  // Sale > Order available (precondition)
  await app.setSetting('Sale Order = Yes');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Sale > Order
  await app.click('xpath=//a[@title="Order" and starts-with(@id,"menu-2-")]');
  await app.waitText('Sale Order List');
  await app.sleep(2);
  // Create/F2: new sale order
  await app.press('F2');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_085 (party used only by order cases)
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_085"]', { insideModal: true, note: 'Pick QA_Party_085 (party used only by order cases)' });
  await app.press('Enter');
  await app.sleep(4);
  // Close the item list if it opened by itself
  await app.click('xpath=//*[normalize-space()="Select Item"]/..//button[contains(@class,"close")]', { optional: true, insideModal: true });
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Item list
  await app.press('Space');
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_Z045', { insideModal: true });
  await app.waitText('QA_Item_Z045');
  await app.sleep(1);
  // Pick QA_Item_Z045
  await app.press('Enter', { note: 'Pick QA_Item_Z045' });
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  await app.sleep(0.5);
  // Qty 1
  await app.press('1');
  await app.sleep(0.5);
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  // Close the item list if it opened by itself
  await app.click('xpath=//*[normalize-space()="Select Item"]/..//button[contains(@class,"close")]', { optional: true, insideModal: true });
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_Z045")]');
  // Save the order
  await app.press('F10');
  // Message: 'Sale Order saved successfully!'
  await app.assertVisible('xpath=//*[contains(text(),"Sale Order saved successfully")]');
  // Not 'Sale Bill saved'
  await app.assertNotVisible('xpath=//*[contains(text(),"Sale Bill") and contains(text(),"uccessfully")]');
  await app.screenshot('TC_CSAL_085');
  await app.waitText('Select Format');
  // Close the print window
  await app.press('Escape');
  await app.sleep(3);
  await app.cleanup(async () => {
    await app.click('xpath=//*[normalize-space()="Select Party"]/..//button[contains(@class,"close")]', { optional: true, insideModal: true });
    await app.click('xpath=//button[contains(normalize-space(),"Close") and contains(@id,"btnEsc")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
