// TC_CMAS_027: Party wise Billing Rate set to M.R.P is picked in that party's sale bill
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p1
// Tags: trade:all, positive, calculation, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Ledger -> QA_Rate_Party -> F3 -> Others -> Billing Rate -> Add Details -> Sales Rate 'M.R.P' -> Update -> Update; then Sale > Bill for QA_Rate_Party with an item whose MRP differs from Rate A
//   - KB: careportal:308689
// Expected:
//   - The bill rate defaults to the item's M.R.P for this party only
// Destructive: yes
// spec-hash: b6391f36ee5cc7db
import { test, expect } from '../../lib/fixtures';

test('Party wise Billing Rate set to M.R.P is picked in that party\'s sale bill → in QA Computer Hardware → pick QA_Rate_027_ → save → The bill rate defaults to the item\'s M.R.P for this party only', { tag: ['@TC_CMAS_027', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_027', createsData: true });
  await app.useCompany('QA Computer Hardware');
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  // Create Party
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  // Party name
  await app.fill('#txtlegername', 'QA_Rate_027_{now}');
  await app.readValue('#txtlegername', 'pty');
  // Station
  await app.click('#ddlstation');
  await app.press('O');
  await app.press('t');
  await app.sleep(2);
  // Station: Others
  await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]');
  await app.sleep(1);
  // Mobile
  await app.fill('#txtMobile', '{{mobile}}', { saveAs: 'mob_1' });
  // Others tab
  await app.click('xpath=//a[normalize-space()="Others"]');
  await app.sleep(1.5);
  // Billing Rate > + Add Details
  await app.click('xpath=//label[normalize-space()="Billing Rate"]/following::button[1]');
  await app.sleep(2);
  // Sales Rate: M.R.P
  await app.select('xpath=//ngb-modal-window//select', 'M.R.P');
  await app.click('xpath=//ngb-modal-window//button[@id="btn-Save" or contains(normalize-space(),"Update") or contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(2);
  // Save the party
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
  // New Sale Bill
  await app.press('Alt+n');
  await app.sleep(5);
  await app.waitText('Select Party');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', '{ctx.pty}', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="{ctx.pty}"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // Party billing rate M.R.P: 120
  await app.assertValue('#txt-salePurchaseRate-0', '120');
  await app.screenshot('TC_CMAS_027_mrp');
  // Close the bill
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true });
  await app.sleep(1.5);
  // Exit without saving
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.press('Alt+h');
  await app.sleep(2);
  await app.press('Alt+n');
  await app.sleep(5);
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // Other party: normal rate 100
  await app.assertValue('#txt-salePurchaseRate-0', '100');
  await app.screenshot('TC_CMAS_027');
  await app.cleanup(async () => {
    // Close the bill
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true });
    await app.sleep(1.5);
    // Exit without saving
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.press('Alt+h');
    await app.sleep(2);
    // Ledger list (Alt+L)
    await app.press('Alt+l');
    await app.waitText('Ledger Master');
    await app.sleep(2);
    // Search QA_Rate_027_{now}
    await app.fill('input[placeholder="Search here.."]', 'QA_Rate_027_{now}');
    await app.sleep(3);
    // Delete QA_Rate_027_{now} (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Rate_027_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
