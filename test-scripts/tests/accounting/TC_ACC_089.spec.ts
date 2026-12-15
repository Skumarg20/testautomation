// TC_ACC_089: Sale Return Delete
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/outstanding-advance.md OA-023
//   - Scenario: Bill Amount = ₹1,000 / Sale Return = ₹400
//   - Manual steps: Create bill ₹1,000 / Create sale return ₹400 / Delete sale return
// Expected:
//   - Outstanding: 1000
//   - Advance: 0
// Destructive: yes
// spec-hash: 0998b7ac79cd6480
import { test, expect } from '../../lib/fixtures';

test('Sale Return Delete → in QA GST Billing General → set Sale Return = Yes → pick QA_OA_089_ → save → pick QA_Item_Nil → Outstanding: 1000', { tag: ['@TC_ACC_089', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_089', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Sale > Return menu (restored after the run)
  await app.setSetting('Sale Return = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Close a party / unsaved-bills popup if one opened
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Party Name field
  await app.click('[formcontrolname="ledgerName"]');
  // Opens Select Party
  await app.press('Enter', { note: 'Opens Select Party' });
  await app.waitText('Select Party');
  await app.sleep(2);
  // Create/F2 in the Select Party window
  await app.press('F2', { target: 'input#SearchBox', note: 'Create/F2 in the Select Party window' });
  await app.waitText('Create Ledger');
  await app.sleep(2);
  // New Bill-By-Bill customer for this case
  await app.fill('#txtlegername', 'QA_OA_089_{today}', { insideModal: true });
  // Group Sundry Debtors
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  await app.click('#ddlstation', { insideModal: true });
  await app.fill('#ddlstation', 'Oth', { insideModal: true });
  await app.sleep(2);
  // Station Others
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { insideModal: true });
  // Mobile (mandatory)
  await app.fill('#txtMobile', '{{mobile}}', { insideModal: true });
  // Save ledger
  await app.press('F10', { target: '#txtMobile' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Close the cleared Create Ledger window
  await app.press('Escape');
  await app.waitText('Are you sure you want to close?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await app.fill('input#SearchBox', 'QA_OA_089_{today}', { insideModal: true });
  await app.sleep(2);
  // Select the new party
  await app.press('Enter', { target: 'input#SearchBox', note: 'Select the new party' });
  await app.sleep(3);
  // New party selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_OA_089_{today}');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Typing opens Select Item
  await app.press('Q', { note: 'Typing opens Select Item' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_Nil', { insideModal: true });
  await app.sleep(3);
  // Pick QA_Item_Nil
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_Nil' });
  await app.sleep(2);
  // Take the first batch / M.R.P lot if that window opened
  await app.press('Enter', { optional: true, note: 'Take the first batch / M.R.P lot if that window opened' });
  await app.sleep(2);
  // Qty cell
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(2);
  // Rate cell
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  await app.press('Control+a');
  // Rate 1000
  await app.fill('#txt-salePurchaseRate-0', '1000');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  // Bill A = 1,000.00 (0% item)
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"1,000.00")]');
  // Remember the bill number
  await app.readValue('[formcontrolname="entryNo"]', 'bno');
  // Save (first F10 can stop on Bill Discount)
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.waitText('Mode Of Payment');
  await app.sleep(1);
  // SAVE with Cash 0 = credit bill
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  await app.sleep(2);
  // Bill Adjustment: save as proposed (if it opens)
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[normalize-space()="Save"]', { optional: true, insideModal: true });
  // Print window = saved
  await app.waitText('Select Format');
  // Close print popup
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(3);
  // Leave the next empty bill
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Side menu Purchase (resets the open group)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Purchase")]');
  await app.sleep(1);
  // Side menu Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Sale")]');
  await app.sleep(1);
  // Sale > Return + (new return)
  await app.click('xpath=//a[@title="Return" and starts-with(@id,"menu-")]/following-sibling::a[contains(@class,"addLInks")][1]');
  await app.waitText('Sale Return Credit Note');
  await app.sleep(3);
  // Date -> Party list
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('input#SearchBox', 'QA_OA_089_{today}', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#SearchBox' });
  // Bill Details popup
  await app.waitText('Returns of Bills');
  // Close it: manual return (no bill reference)
  await app.click('xpath=//ngb-modal-window//button[contains(@class,"close")]', { insideModal: true });
  await app.sleep(3);
  // Typing opens Select Item
  await app.press('Q', { note: 'Typing opens Select Item' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_Nil', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(2);
  // Take the batch / lot if asked
  await app.press('Enter', { optional: true, note: 'Take the batch / lot if asked' });
  await app.sleep(1.5);
  await app.press('Control+A');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+a');
  // Rate 400
  await app.fill('#txt-salePurchaseRate-0', '400');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Return line 400.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"400.00")]');
  // Cr. Note number
  await app.readValue('[formcontrolname="entryNo"]', 'cr1');
  // Save
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.waitText('Mode Of Payment');
  // Refund 0
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  await app.sleep(2);
  // Bill Adjustment: Save
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[normalize-space()="Save"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.clickText('Proceed', { optional: true, insideModal: true });
  await app.clickText('Yes', { optional: true, insideModal: true });
  // Saved: print popup
  await app.waitText('Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(3);
  // Close the next return's party list
  await app.press('Escape');
  await app.sleep(1.5);
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Menu search
  await app.click('xpath=//div[contains(@class,"searchType")]/span[contains(@class,"searchIcon")]');
  await app.sleep(1);
  await app.click('xpath=//div[contains(@class,"searchType")]/input');
  await app.waitText('Search All');
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Type to search"]', 'Return', { insideModal: true });
  // Sale / Return list
  await app.click('xpath=//ngb-modal-window//p[normalize-space()="Sale / Return"]', { insideModal: true });
  await app.waitText('Sale Return Credit Note List');
  await app.sleep(4);
  // Focus our return
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.cr1}"]]//div[@col-id="entryNo"]');
  // Row menu
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.cr1}"]]//div[@col-id="1"]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  // Delete
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.cr1}"]]//a[contains(@class,"dropdown-item") and normalize-space()="Delete"]');
  await app.waitText('Do you want to delete this Cr Note No.- {ctx.cr1}');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(4);
  // Return gone from the list
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.cr1}"]]');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Close a party / unsaved-bills popup if one opened
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.click('[formcontrolname="ledgerName"]');
  // Select Party
  await app.press('Enter', { note: 'Select Party' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.fill('input#SearchBox', 'QA_OA_089_{today}', { insideModal: true });
  await app.sleep(2.5);
  // F8: Outstanding of the highlighted party (same bill-wise view as Outstanding Report ledger-wise)
  await app.press('F8', { target: 'input#SearchBox' });
  await app.sleep(3.5);
  // Outstanding window (bill-wise)
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Outstanding") and contains(.,"Due Date")]');
  // After deleting the return Bill A is back to 1,000 outstanding
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"{ctx.bno}")][contains(.,"1,000.00")]');
  // Deleted return not counted
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"400.00")]');
  await app.screenshot('TC_ACC_089');
  // Close Outstanding
  await app.press('Escape');
  await app.sleep(1);
  // Close Select Party
  await app.press('Escape', { note: 'Close Select Party' });
  await app.sleep(1);
  // Close the bill without saving
  await app.closeForm();
});
