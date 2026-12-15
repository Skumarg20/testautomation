// TC_CHEM_014: Party with Narco/Sch-H billing = No cannot be billed a narcotic / Schedule H item
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:chemist, trade:pharma, narcotic, negative, passed
// Preconditions:
//   - Settings: Narco/Sch-H Item Billing Required? = Yes
//   - Data: party QA_NARCO_OFF with the ledger Narco/Sch-H billing option = No; item QA_SCHH_ITEM with Schedule Drug = Schedule H
//   - Manual steps: Sale > Bill -> Create -> party QA_NARCO_OFF -> add QA_SCHH_ITEM
//   - KB: registry:setting:102; transaction-flow.md guard ladder :10511 narcoticitemfind(); careportal:307943 (ban Narco / Sch H / H1 item billing for a particular ledger); careportal:307944 (alert 'Item is Banned for Selected Party'; resolved by Ledger > Others > Add Details > Other Info > Narco / Sch-H Item Billing = Allow All)
//   - Answered from KB: careportal:307944 - billing a banned narcotic / Schedule H item to that party shows the alert 'Item is Banned for Selected Party'
//   - Data: item QA_SCHH_ITEM (Schedule H = Yes, Schedule Drug = Schedule H) with batch QA_SH1 x10 (restock purchase QA-RS2); the steps create their own banned party QA_NARCO_OFF_<run stamp> (Ban Both); the ledger options are Allow All / Ban Both / Ban Narco / Ban Sch-H1 / Ban Sch-H2
// Expected:
//   - Alert 'Item is Banned for Selected Party' and QA_SCHH_ITEM is not billed to QA_NARCO_OFF
//   - After setting the ledger's Narco / Sch-H Item Billing to 'Allow All' the item can be billed
// Destructive: yes
// spec-hash: ba0334ee5030a26d
import { test, expect } from '../../lib/fixtures';

test('Party with Narco/Sch-H billing = No cannot be billed a narcotic / Schedule H it… → in QA Pharma Distribution → save → Alert \'Item is Banned for Selected Party\' and QA_SCHH_ITEM is not bil…', { tag: ['@TC_CHEM_014', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_014', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Narco/Sch-H Item Billing Required? = Yes'] });
  // Precondition: Narco/Sch-H Item Billing Required? = Yes
  await app.ensureSetting('Narco/Sch-H Item Billing Required? = Yes', { optionalEnv: true });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave the bill (Esc)
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  // Exit without saving, when asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2.5);
  // Close the party list of the next bill, if one opened
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  // Close button of the bill, if still open
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Exit without saving, when asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.assertSetting('Narco/Sch-H Item Billing Required? = Yes');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Shortcut Alt+L: Ledger list
  await app.press('Alt+l');
  await app.sleep(5);
  // Create Party
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  // New QA_ party, unique per run
  await app.fill('#txtlegername', 'QA_NARCO_OFF_{now}');
  await app.readValue('#txtlegername', 'pty');
  // Station
  await app.click('#ddlstation');
  await app.press('O');
  await app.press('t');
  await app.sleep(2);
  // Station: Others
  await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]');
  await app.sleep(1);
  await app.assertValue('#ddlstation', 'Others');
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}', { saveAs: 'mob_1' });
  // Others tab
  await app.click('xpath=//a[normalize-space()="Others"]');
  await app.sleep(2);
  // Others > + Add Details (Other Info)
  await app.click('#btnOthers');
  await app.waitText('Narco/Sch-H Item Billing');
  await app.sleep(1.5);
  // Narco/Sch-H Item Billing = Ban Both
  await app.select('#ddlNarcoSchHItemBilling', 'Ban Both');
  await app.sleep(1);
  await app.assertValue('xpath=//ngb-modal-window//select[@id="ddlNarcoSchHItemBilling"]', 'Ban Both');
  // Save Other Info
  await app.click('xpath=//ngb-modal-window//button[@id="btn-Save"]', { insideModal: true });
  await app.sleep(2);
  // Save the party
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Leave the ledger form
  await app.press('Escape');
  await app.sleep(2);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Shortcut: new Sale Bill
  await app.press('Alt+N');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search the new party
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', '{ctx.pty}', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="{ctx.pty}"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', '{ctx.pty}');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type QA_SCHH_ITEM
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('S');
  await app.press('C');
  await app.press('H');
  await app.press('H');
  await app.press('_');
  await app.press('I');
  await app.press('T');
  await app.press('E');
  await app.press('M');
  await app.sleep(3);
  // Pick QA_SCHH_ITEM (Schedule H item)
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_SCHH_ITEM"]', { insideModal: true, note: 'Pick QA_SCHH_ITEM (Schedule H item)' });
  await app.sleep(2);
  // Alert 'Item is Banned for Selected Party'
  await app.waitText('Item is Banned for Selected Party');
  await app.screenshot('TC_CHEM_014_banned');
  // QA_SCHH_ITEM is not billed (no batch taken)
  await app.assertNotVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QA_SH1")])[1]', { note: 'QA_SCHH_ITEM is not billed (no batch taken)' });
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
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Shortcut: new Sale Bill
  await app.press('Alt+N');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search the new party
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type QA_SCHH_ITEM
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('S');
  await app.press('C');
  await app.press('H');
  await app.press('H');
  await app.press('_');
  await app.press('I');
  await app.press('T');
  await app.press('E');
  await app.press('M');
  await app.sleep(3);
  // Pick QA_SCHH_ITEM (Schedule H item)
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_SCHH_ITEM"]', { insideModal: true, note: 'Pick QA_SCHH_ITEM (Schedule H item)' });
  await app.sleep(2);
  // Allow All party: only the confirmation 'QA_SCHH_ITEM is Schedule H!'
  await app.waitText('QA_SCHH_ITEM is Schedule H!');
  // Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(2);
  // Party with Narco/Sch-H Item Billing = Allow All (default): batch window opens
  await app.waitText('Closing Qty.', { note: 'Party with Narco/Sch-H Item Billing = Allow All (default): batch window opens' });
  // Take batch QA_SH1
  await app.press('Enter', { note: 'Take batch QA_SH1' });
  await app.sleep(2);
  // QA_SCHH_ITEM can be billed to an Allow All party
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QA_SH1")])[1]');
  await app.screenshot('TC_CHEM_014_allowed');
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
