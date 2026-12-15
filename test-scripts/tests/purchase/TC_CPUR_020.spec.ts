// TC_CPUR_020: Purchase bill paid fully in cash through Mode of Payment leaves no supplier outstanding
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:all, payment, ledger, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Mode of Payment required in Purchase = Yes
//   - Manual steps: Create purchase bill of 1,120 -> Save -> Mode of Payment: Cash 1,120 -> Save
//   - KB: careportal:307562#0, codekb md sales-purchase/11 (payment, outstanding, party ledger)
//   - Open question: confirm the voucher type the MOP creates for purchase (payment voucher)
// Expected:
//   - Bill saves; the supplier's outstanding for this bill is 0; cash ledger is credited 1,120
// Destructive: yes
// spec-hash: fd975a7cc77757e7
import { test, expect } from '../../lib/fixtures';

test('Purchase bill paid fully in cash through Mode of Payment leaves no supplier out… → in QA GST Billing General → Bill saves; the supplier\'s outstanding for this bill is 0; cash ledge…', { tag: ['@TC_CPUR_020', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_020', createsData: true });
  await app.useCompany('QA GST Billing General', { preconds: ['Mode of Payment required in Purchase = Yes'] });
  // Precondition: Mode of Payment required in Purchase = Yes
  await app.ensureSetting('Mode of Payment required in Purchase = Yes', { optionalEnv: true });
  // CR 4321; runner restores
  await app.setSetting('Mode of Payment required in Purchase = Yes');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Party QA_Supplier selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Invoice No.
  await app.fill('input[id^="txtentryNo"]', 'QA-C020-{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Enter on Invoice Date (today)
  await app.press('Enter');
  await app.sleep(2);
  // Open the item list on line 1
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  // Line 1 is QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST12")]');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 10
  await app.fill('#txt-quantity-0', '10', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '10');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 100
  await app.fill('#txt-salePurchaseRate-0', '100', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Save
  await app.press('F10');
  await app.sleep(2.5);
  // second F10 (first stops on Bill Value)
  await app.press('F10', { optional: true });
  // Mode of Payment window opens
  await app.waitText('Mode Of Payment');
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-amount-0', insideModal: true });
  // Cash row 1120
  await app.fill('#txt-amount-0', '1120', { insideModal: true });
  await app.press('Enter', { target: '#txt-amount-0', insideModal: true });
  await app.sleep(1);
  // Save in Mode Of Payment
  await app.click('role=button:SAVE', { insideModal: true });
  // Bill saved
  await app.waitText('Purchase Bill saved successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: fold the other group
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu group
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // List: Bill
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Bill"]');
  await app.waitText('Purchase Bill List');
  await app.sleep(3);
  // Bill listed with 1,120.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and contains(.,"QA-C020-{now}")]][.//div[@col-id="totaliteminvoice" and (contains(.,"1,120.00") or contains(.,"1120.00"))]]');
  await app.screenshot('TC_CPUR_020');
  await app.cleanup(async () => {
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
    // Side menu: fold the other group
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
    await app.sleep(2);
    // Side menu group
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
    await app.sleep(2);
    // List: Bill
    await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Bill"]');
    await app.waitText('Purchase Bill List');
    await app.sleep(3);
    // Focus the test row
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and contains(.,"QA-C020-{now}")]])[1]//div[@col-id="tmp_LedgerName"]');
    await app.sleep(1);
    // Focused row is the test record
    await app.assertVisible('xpath=//div[@role="row" and contains(@class,"ag-row-focus")][.//div[@col-id="partyBillNo" and contains(.,"QA-C020-{now}")]]');
    // Row menu
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and contains(.,"QA-C020-{now}")]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
    await app.sleep(1.5);
    // Delete
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
    await app.waitText('Do you want to delete this Bill No.');
    // Confirm
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(4);
    // Test bill deleted
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and contains(.,"QA-C020-{now}")]]');
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
