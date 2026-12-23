// TC_CSAL_135: Drafts of Sale and Purchase are listed separately
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, draft, passed
// Preconditions:
//   - Data: one sale draft, one purchase draft
//   - KB: vimeo:1230153274; shared-child-components.md 10 (FromPage Sale / Purchase)
//   - Data: makes its own drafts (sale 300.00, purchase 160.00) and deletes them at the end
// Expected:
//   - Sale > Draft lists only the sale draft; Purchase > Draft only the purchase draft
// Destructive: yes
// spec-hash: 736d8cbefe064024
import { test, expect } from '../../lib/fixtures';

test('Drafts of Sale and Purchase are listed separately → in QA Pharma Distribution → Sale > Draft lists only the sale draft; Purchase > Draft only the pur…', { tag: ['@TC_CSAL_135', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_135', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Pharma Distribution');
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
  // Party QA_Party_Interstate
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true });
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
  await app.sleep(3);
  // Item row
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Batch window (when shown): QAB1
  await app.press('Enter', { target: 'xpath=//ngb-modal-window//div[@col-id="batchName"][normalize-space()="QAB1"]', optional: true, note: 'Batch window (when shown): QAB1' });
  await app.sleep(1.5);
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  // Quantity 3
  await app.press('3');
  await app.press('Enter');
  await app.sleep(1.5);
  // Free -> Sale Rate
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  // Rate 100.00
  await app.press('Enter');
  await app.sleep(2);
  // 'Update Change Rate', if shown: Don't Store
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true });
  // Sale bill 300.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"Invoice Value")]/parent::*[contains(.,"300.00")]');
  // Save As Draft (sale)
  await app.click('xpath=//button[starts-with(@id,"btnDraft")]');
  await app.sleep(3);
  // Draft kept; a new bill opens
  await app.waitText('Select Party');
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
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Shortcut: new Purchase Bill
  await app.press('Alt+P');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Party Cash Account
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="Cash Account"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  // 'How would you like to create your purchase bill?': Start Manual Entry
  await app.click('xpath=//button[contains(normalize-space(),"Start Manual Entry")]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { insideModal: true });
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
  await app.sleep(3);
  // Item row
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Batch cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="batchLinkID"]', { insideModal: true, note: 'Batch cell' });
  await app.sleep(1);
  // Batch QADRAFT1
  await app.fill('#txt-batchLinkID-0', 'QADRAFT1', { insideModal: true, note: 'Batch QADRAFT1' });
  await app.press('Enter');
  await app.sleep(1.5);
  // Expiry 12/2028
  await app.fill('#txt-expiryDate-0', '12/2028', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  // Qty 2
  await app.fill('#txt-quantity-0', '2', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  // Free
  await app.press('Enter');
  await app.sleep(1.5);
  // Rate 80.00
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  // Leave the line
  await app.press('Escape');
  // Batch Details popup
  await app.waitText('Batch Details', { note: 'Batch Details popup' });
  // Batch Details: next field
  await app.press('Enter', { note: 'Batch Details: next field' });
  await app.sleep(1);
  // Batch Details: next field
  await app.press('Enter', { note: 'Batch Details: next field' });
  await app.sleep(1);
  // Batch Details: next field
  await app.press('Enter', { note: 'Batch Details: next field' });
  await app.sleep(1);
  // Batch Details: next field
  await app.press('Enter', { note: 'Batch Details: next field' });
  await app.sleep(1);
  // Popup done
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Batch Details")]');
  // Purchase Invoice Value 160.00
  await app.assertVisible('xpath=//*[contains(text(),"Invoice Value")]/ancestor::*[contains(.,"160.00")][1]');
  // Invoice No. (required)
  await app.fill('xpath=//input[starts-with(@id,"txtentryNo")]', 'QA-DRF1', { insideModal: true });
  // Leave Invoice No.
  await app.press('Tab');
  await app.sleep(1.5);
  // Save As Draft (purchase)
  await app.click('xpath=//button[starts-with(@id,"btnDraft")]', { insideModal: true });
  await app.sleep(3);
  // Draft kept; a new purchase opens
  await app.waitText('Select Party');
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
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Side menu Purchase (resets the open group)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Purchase")]');
  await app.sleep(1);
  // Side menu Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Sale")]');
  await app.sleep(1);
  // Sale > Draft
  await app.click('xpath=//a[@title="Draft" and starts-with(@id,"menu-2-")]');
  await app.waitText('Drafts');
  await app.sleep(4);
  // Sale draft listed (QA_Party_Interstate, Sale Bill, 300.00)
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"QA_Party_Interstate")][contains(.,"Sale Bill")][contains(.,"300.00")]');
  // Purchase draft not listed here
  await app.assertNotVisible('xpath=//div[@role="row"][contains(.,"Cash Account")][contains(.,"160.00")]');
  await app.screenshot('TC_CSAL_135_sale');
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Side menu Sale (resets the open group)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Sale")]');
  await app.sleep(1);
  // Side menu Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Purchase")]');
  await app.sleep(1);
  // Purchase > purchase draft
  await app.click('xpath=//a[@title="purchase draft" and starts-with(@id,"menu-")]');
  await app.sleep(4);
  // Purchase draft listed (Cash Account, Purchase Bill, 160.00)
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"Cash Account")][contains(.,"160.00")][contains(.,"Purchase")]');
  // Sale draft not listed here
  await app.assertNotVisible('xpath=//div[@role="row"][contains(.,"QA_Party_Interstate")][contains(.,"Sale Bill")][contains(.,"300.00")]');
  await app.screenshot('TC_CSAL_135_purchase');
  await app.cleanup(async () => {
    // Dashboard first
    await app.press('Alt+H');
    await app.sleep(3);
    // Side menu Purchase (resets the open group)
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Purchase")]');
    await app.sleep(1);
    // Side menu Sale
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Sale")]');
    await app.sleep(1);
    // Sale > Draft
    await app.click('xpath=//a[@title="Draft" and starts-with(@id,"menu-2-")]');
    await app.sleep(4);
    // Focus our sale draft
    await app.click('xpath=//div[@role="row"][contains(.,"QA_Party_Interstate")][contains(.,"Sale Bill")][contains(.,"300.00")]//div[@col-id][1]', { optional: true });
    // Delete our sale draft
    await app.click('xpath=//div[@role="row"][contains(.,"QA_Party_Interstate")][contains(.,"Sale Bill")][contains(.,"300.00")]//button[contains(@class,"mksBtn") and contains(@class,"del")]', { optional: true });
    await app.sleep(1.5);
    // Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Dashboard first
    await app.press('Alt+H');
    await app.sleep(3);
    // Side menu Sale (resets the open group)
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Sale")]');
    await app.sleep(1);
    // Side menu Purchase
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Purchase")]');
    await app.sleep(1);
    // Purchase > purchase draft
    await app.click('xpath=//a[@title="purchase draft" and starts-with(@id,"menu-")]');
    await app.sleep(4);
    // Focus our purchase draft
    await app.click('xpath=//div[@role="row"][contains(.,"Cash Account")][contains(.,"160.00")]//div[@col-id][1]', { optional: true });
    // Delete our purchase draft
    await app.click('xpath=//div[@role="row"][contains(.,"Cash Account")][contains(.,"160.00")]//button[contains(@class,"mksBtn") and contains(@class,"del")]', { optional: true });
    await app.sleep(1.5);
    // Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
