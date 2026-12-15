// TC_ACC_109: Bill-Time Excess Payment (Not Allowed)
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/outstanding-advance.md OA-043
//   - Scenario: Bill Amount = ₹1,000 / User enters Paid at save = ₹1,200
//   - Manual steps: Create sale bill ₹1,000 / Enter payment ₹1,200 / Try to save bill
// Expected:
//   - Outstanding: 0
//   - Advance: 0
// Destructive: yes
// spec-hash: 0e11adc761700fed
import { test, expect } from '../../lib/fixtures';

test('Bill-Time Excess Payment (Not Allowed) → in QA GST Billing General → set Mode of Payment required in Sale = Yes → pick QA_C109_ → save → pick QA_Item_Exempt → Outstanding: 0', { tag: ['@TC_ACC_109', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_109', createsData: true });
  await app.useCompany('QA GST Billing General');
  // Saving a bill opens Mode Of Payment (runner restores)
  await app.setSetting('Mode of Payment required in Sale = Yes');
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
  // New Sale Bill
  await app.press('Alt+n');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Create/F2 in Select Party
  await app.press('F2', { target: 'input#SearchBox', note: 'Create/F2 in Select Party' });
  await app.waitText('Create Ledger');
  await app.sleep(2);
  // New customer only for this case
  await app.fill('#txtlegername', 'QA_C109_{now}', { insideModal: true });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  await app.click('#ddlstation', { insideModal: true });
  await app.fill('#ddlstation', 'Oth', { insideModal: true });
  await app.sleep(2);
  // Station Others
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { insideModal: true });
  // Mobile (mandatory)
  await app.fill('#txtMobile', '{{mobile}}', { insideModal: true });
  // Save
  await app.press('F10', { target: '#txtMobile' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape');
  await app.waitText('Are you sure you want to close?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  // Close Select Party
  await app.press('Escape', { note: 'Close Select Party' });
  await app.sleep(1.5);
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
  // New Sale Bill
  await app.press('Alt+n');
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_C109_{now}', { insideModal: true });
  await app.sleep(2.5);
  // QA_C109_{now}
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_C109_{now}"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_C109_{now}');
  // Bill number
  await app.readValue('[formcontrolname="entryNo"]', 'a');
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Open Select Item (may already be open)
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open Select Item (may already be open)' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_Exempt', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_Exempt")]');
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('2', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '20');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  // Bill value 1000
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"1,000.00")]');
  // Save
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  // Mode Of Payment opens
  await app.assertVisible('#BalanceAdjusted');
  await app.sleep(1);
  await app.press('Control+a', { target: '.modal.show #txt-amount-0 >> nth=0' });
  // Cash received 1500
  await app.fill('.modal.show #txt-amount-0 >> nth=0', '1500', { insideModal: true });
  await app.press('Enter', { target: '.modal.show #txt-amount-0 >> nth=0' });
  await app.sleep(1);
  await app.click('role=button:SAVE', { insideModal: true });
  // Refused
  await app.waitText('Please Enter less then Bill amount');
  // Mode Of Payment stays open
  await app.assertVisible('#BalanceAdjusted');
  await app.screenshot('a_refused');
  // Close Mode Of Payment
  await app.press('Escape');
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
  // Party Wise Outstanding
  await app.press('Alt+o');
  await app.sleep(4);
  // No bill saved: party has no outstanding
  await app.assertNotVisible('xpath=//div[@role="row"]//div[@col-id="LedgerName" and normalize-space(.)="QA_C109_{now}"]');
});
