// TC_ACC_068: Sale Bill Modify (Increase Amount)
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/outstanding-advance.md OA-002
//   - Scenario: Original Bill = ₹1,000 / Modified Bill = ₹1,500
//   - Manual steps: Create sale bill ₹1,000 / Modify bill amount to ₹1,500 / Save bill
// Expected:
//   - Outstanding: 1500
// Destructive: yes
// spec-hash: 05ec42f4d463747a
import { test, expect } from '../../lib/fixtures';

test('Sale Bill Modify (Increase Amount) → in QA Garment → pick QA_OA_068_ → save → Outstanding: 1500', { tag: ['@TC_ACC_068', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_068', createsData: true });
  await app.useCompany('QA Garment');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.assertSetting('Mode of Payment required in Sale = Yes');
  await app.press('Alt+H');
  await app.sleep(3);
  // New Sale Bill
  await app.press('Alt+n');
  await app.sleep(5);
  await app.waitText('Select Party');
  await app.sleep(2);
  // Create a new customer for this case
  await app.press('F2', { target: 'input#SearchBox' });
  await app.waitText('Create Ledger');
  await app.sleep(2);
  await app.fill('#txtlegername', 'QA_OA_068_{now}', { insideModal: true, saveAs: 'cust' });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  await app.click('#ddlstation', { insideModal: true });
  await app.fill('#ddlstation', 'Oth', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { insideModal: true });
  await app.fill('#txtMobile', '{{mobile}}', { insideModal: true });
  // Save ledger
  await app.press('F10', { target: '#txtMobile' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape');
  await app.waitText('Are you sure you want to close?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await app.fill('input#SearchBox', 'QA_OA_068_{now}', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#SearchBox' });
  await app.sleep(3);
  // Bill A number
  await app.readValue('[formcontrolname="entryNo"]', 'bn');
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA Outstanding Exempt Item', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  // Take the first variant if a parameter list opens
  await app.press('Enter', { ifText: 'Show All Parameter', note: 'Take the first variant if a parameter list opens' });
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', '1000');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Save
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Cash Account left 0 = credit bill
  await app.click('role=button:SAVE', { insideModal: true });
  await app.waitText('Bill Adjustment', { optional: true, timeoutMs: 8000 });
  await app.press('F10', { ifText: 'Bill Adjustment' });
  await app.waitText('Select Format');
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Sale Bill List
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  await app.sleep(2);
  await app.waitText('{ctx.bn}');
  await app.clickText('{ctx.bn}');
  await app.sleep(2);
  await app.press('Enter');
  await app.waitText('Bill Details');
  await app.sleep(4);
  // Safety: Bill A opened
  await app.assertValue('[formcontrolname="entryNo"]', '{ctx.bn}');
  // Alert naming adjusting voucher, if shown
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok"]', { optional: true, insideModal: true });
  // F3 Modify
  await app.click('xpath=//button[contains(normalize-space(),"Modify")]');
  await app.sleep(4);
  // Rate cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="salePurchaseRate"])[1]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', '1500');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Save the modified bill
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  await app.click('role=button:SAVE', { insideModal: true });
  await app.waitText('Bill Adjustment', { optional: true, timeoutMs: 8000 });
  await app.press('F10', { ifText: 'Bill Adjustment' });
  // Move amount into Advance? Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.waitText('Select Format');
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(3);
  await app.press('Alt+n');
  await app.sleep(5);
  await app.waitText('Select Party');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', '{ctx.cust}', { insideModal: true });
  await app.sleep(2);
  // F8 Outstanding of the customer
  await app.press('F8');
  await app.waitText('Outstanding');
  await app.sleep(3);
  // Bill A outstanding = 1500
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[normalize-space()="{ctx.bn}"]][.//div[@col-id][normalize-space()="1,500.00" or normalize-space()="1500.00"]]');
  // No negative (advance) row
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row"]//div[@col-id][starts-with(normalize-space(),"-")]');
  await app.screenshot('TC_ACC_068');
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
