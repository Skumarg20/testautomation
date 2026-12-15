// TC_MSTR_088: Edit a ledger that is already used on a posted bill (change name/group/GSTIN)
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, unverified, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/masters.md MS-21 (UNVERIFIED (checklist: edit after posting))
//   - Group: Ledger master (customer / vendor)
// Expected:
//   - UNVERIFIED: whether the existing bill changes. Group change on a ledger with transactions is a risk
// Destructive: yes
// spec-hash: fa85500a9c339e07
import { test, expect } from '../../lib/fixtures';

test('Edit a ledger that is already used on a posted bill (change name/group/GSTIN) → in QA Grocery → pick QA_Used088_ → save → UNVERIFIED: whether the existing bill changes. Group change on a ledg…', { tag: ['@TC_MSTR_088', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_088', createsData: true });
  await app.useCompany('QA Grocery');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Shortcut Alt+L: Ledger list
  await app.press('Alt+l');
  await app.sleep(5);
  // Create Party
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  // Ledger Name
  await app.fill('#txtlegername', 'QA_Used088_{now}');
  await app.click('#ddlstation');
  // Station Others
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.press('Enter');
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}');
  // Save the party
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Leave the ledger form
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Basic Setting', { insideModal: true });
  // Ask Party in Retail Billing = Ask on Spacebar (put back at the end)
  await app.select('#txtaskpartyinretailbilling', 'Ask on Spacebar');
  await app.sleep(2);
  // Close the panel (applies)
  await app.press('Escape');
  await app.sleep(3);
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Space', { target: '[formcontrolname="ledgerName"]' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Used088_{now}', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Used088_{now}"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Used088_{now}');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Select Item');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  // Pick QA_Item_GST12 (M.R.P 120)
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12 (M.R.P 120)' });
  // MRP window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  await app.press('Enter');
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  await app.press('1', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(0.5);
  // Qty 1
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Line done
  await app.press('Enter', { target: '#txt-discount2-0' });
  await app.sleep(1);
  await app.press('F10');
  await app.sleep(1.5);
  // Save (second F10 from Bill Discount)
  await app.press('F10');
  await app.sleep(4);
  // Mode Of Payment window
  await app.assertVisible('#BalanceAdjusted');
  // SAVE in Mode Of Payment
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  await app.waitText('Sale Bill Saved Successfully');
  // Close the print popup
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_Used088_{now}');
  await app.sleep(3);
  // Select the ledger row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Used088_{now}"]]', { note: 'Select the ledger row' });
  // Edit/F3 on that row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Used088_{now}"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('Modify Party');
  await app.sleep(2);
  await app.assertValue('#txtlegername', 'QA_Used088_{now}');
  await app.click('#txtlegername');
  await app.press('Control+a');
  // New party name
  await app.fill('#txtlegername', 'QA_Used088b_{now}');
  // F10 Update
  await app.click('xpath=//button[contains(normalize-space(.),"Update")]');
  await app.waitText('Record Updated Successfully');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Sale bill list
  await app.press('Alt+m');
  await app.sleep(4);
  // Old bill shows the new name (linked by id)
  await app.assertText('QA_Used088b_{now}');
  await app.screenshot('TC_MSTR_088');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+n');
    await app.waitText('Invoice Value');
    await app.sleep(4);
    await app.click('#aControlRoomSetting');
    await app.waitText('Sale Bill Setting');
    await app.clickText('Basic Setting', { insideModal: true });
    // Put the panel back
    await app.select('#txtaskpartyinretailbilling', 'Don\'t Ask');
    await app.press('Escape');
    await app.sleep(3);
    await app.press('Escape', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
