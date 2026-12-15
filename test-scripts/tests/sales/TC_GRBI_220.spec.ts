// TC_GRBI_220: Ask Party/Cash on Bill Conversion from Counter Sale: Billing defaults to Cash, Supermarket asks party
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, counter-sale, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Counter Sale tab > Ask Party/Cash on Bill Conversion from Counter Sale (CR 287): read the default in a Billing company and a Supermarket company
//   - Manual steps: In each company convert a counter sale customer to bill and watch the ledger step
//   - KB: registry setting 287 (6th index 0-ask party, 1-cash; base ^^^^^^0, business types 3 and 5 ^^^^^^1), ContRoomSettingCounterSale form field askpartyorcash
// Expected:
//   - Billing [General] (3): default 1 = Cash; the converted bill is on Cash without a party prompt
//   - Supermarket (17): default 0 = ask party; the party ledger list opens on conversion
// Destructive: yes
// spec-hash: fca7ae401a7a0e7a
import { test, expect } from '../../lib/fixtures';

test('Ask Party/Cash on Bill Conversion from Counter Sale: Billing defaults to Cash… → in QA Billing General → set Counter Sale = Yes → Billing [General] (3): default 1 = Cash; the converted bill is on Cas…', { tag: ['@TC_GRBI_220', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_220', createsData: true });
  await app.useCompany('QA Billing General');
  await app.setSetting('Counter Sale = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Counter Sale
  await app.press('Alt+A');
  await app.waitText('Counter Sale [Multi Customers]');
  await app.sleep(3);
  await app.click('#txt-Customer-0', { optional: true });
  await app.press('Control+a');
  // Customer 1
  await app.fill('#txt-Customer-0', '1');
  await app.press('Enter', { target: '#txt-Customer-0' });
  await app.sleep(1);
  // Enter on Barcode opens the item list
  await app.press('Enter', { note: 'Enter on Barcode opens the item list' });
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true });
  // Take QA_Item_GST5 qty 1
  await app.press('Enter');
  await app.sleep(3);
  // Accept a lot window if one opens
  await app.press('Enter', { optional: true });
  await app.sleep(2);
  // Line stored
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]]');
  // Leave the empty next line
  await app.press('Escape');
  // Stay in Counter Sale
  await app.clickText('No', { optional: true, insideModal: true });
  await app.sleep(1);
  // Convert To Bill
  await app.press('F10');
  await app.waitText('Bill Conversion');
  await app.fill('#fromCustId', '1', { insideModal: true });
  await app.click('#btn-Save', { insideModal: true });
  await app.sleep(4);
  await app.waitText('Sale Bill');
  // No party prompt
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Select Party")]');
  // Billing: converted bill on Cash
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  await app.screenshot('TC_GRBI_220_billing');
  await app.cleanup(async () => {
    // Leave the bill / popup
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Close button of the bill, if still open
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  await app.useCompany('QA Grocery');
  await app.setSetting('Counter Sale = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Counter Sale
  await app.press('Alt+A');
  await app.waitText('Counter Sale [Multi Customers]');
  await app.sleep(3);
  await app.click('#txt-Customer-0', { optional: true });
  await app.press('Control+a');
  // Customer 1
  await app.fill('#txt-Customer-0', '1');
  await app.press('Enter', { target: '#txt-Customer-0' });
  await app.sleep(1);
  // Enter on Barcode opens the item list
  await app.press('Enter', { note: 'Enter on Barcode opens the item list' });
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true });
  // Take QA_Item_GST5 qty 1
  await app.press('Enter');
  await app.sleep(3);
  // Accept a lot window if one opens
  await app.press('Enter', { optional: true });
  await app.sleep(2);
  // Line stored
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]]');
  // Leave the empty next line
  await app.press('Escape');
  // Stay in Counter Sale
  await app.clickText('No', { optional: true, insideModal: true });
  await app.sleep(1);
  // Convert To Bill
  await app.press('F10');
  await app.waitText('Bill Conversion');
  await app.fill('#fromCustId', '1', { insideModal: true });
  await app.click('#btn-Save', { insideModal: true });
  await app.sleep(4);
  // Supermarket: party list opens on conversion
  await app.waitText('Select Party');
  await app.screenshot('TC_GRBI_220_grocery');
  await app.cleanup(async () => {
    // Leave the bill / popup
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Close button of the bill, if still open
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
