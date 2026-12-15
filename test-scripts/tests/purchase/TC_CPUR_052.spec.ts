// TC_CPUR_052: 'Multi Unit Required In Purchase' = No shows a single unit column
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:all, settings, multiunit, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Multi Unit Required In Purchase = No
//   - Manual steps: Create purchase bill
//   - KB: registry setting 4317, codekb md sales-purchase/09 2.7
// Expected:
//   - No unit selector in the grid; quantity is entered in the item's first unit
// Destructive: yes
// spec-hash: 6d5256c23bbf1733
import { test, expect } from '../../lib/fixtures';

test('\'Multi Unit Required In Purchase\' = No shows a single unit column → in QA Billing General → No unit selector in the grid; quantity is entered in the item\'s first…', { tag: ['@TC_CPUR_052', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_052', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Multi Unit Required In Purchase = No'] });
  // Precondition: Multi Unit Required In Purchase = No
  await app.ensureSetting('Multi Unit Required In Purchase = No', { optionalEnv: true });
  await app.setSetting('Multi Unit Required In Purchase = No');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Invoice No. QA-C052-{now}
  await app.fill('input[id^="txtentryNo"]', 'QA-C052-{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor on Invoice Date
  await app.assertVisible('input[id^="txtisInvoiceDate"]:focus');
  // Invoice Date today
  await app.press('Enter');
  await app.sleep(2);
  // Close a pending window if any
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Line 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST12")]');
  // One Qty column
  await app.assertVisible('#txt-quantity-0');
  // No Unit-1 / Unit-2 cells
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-header-cell")][contains(normalize-space(.),"Unit-2") or contains(normalize-space(.),"Unit 2")]');
  // No unit selector cell
  await app.assertNotVisible('#txt-unitToEnteredValue-0');
  await app.screenshot('TC_CPUR_052');
  await app.cleanup(async () => {
    // Esc: close the open form
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close a party list, if open
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the form
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    // Leave the unsaved form: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Alt+H', { optional: true });
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
