// TC_MSTR_071: Create a ledger with full details: address, country, state, city, pincode, GSTIN, opening balance with Dr/Cr, credit days, mobile, WhatsApp
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/masters.md MS-04 (KB careportal_enriched_v5.csv#82cf84c4, #9eac622d)
//   - Group: Ledger master (customer / vendor)
// Expected:
//   - All values persist and show again on Modify. Opening balance side for a customer is Debit, for a supplier Credit
// Destructive: yes
// spec-hash: d01058a0d2a2c0c0
import { test, expect } from '../../lib/fixtures';

test('Create a ledger with full details: address, country, state, city, pincode, GSTI… → in QA Billing General → save → All values persist and show again on Modify. Opening balance side for…', { tag: ['@TC_MSTR_071', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_071', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Create Party
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', 'QA_CustFull_071_{now}');
  // Station
  await app.click('#ddlstation');
  await app.press('O');
  await app.press('t');
  await app.sleep(2);
  // Station: Others
  await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]');
  await app.sleep(1);
  await app.assertValue('#ddlstation', 'Others');
  await app.fill('xpath=//label[contains(normalize-space(),"Address")]/following::input[1]', '12 Test Street', { optional: true });
  await app.assertValue('#ddlCountryLinkID', 'India');
  await app.select('#ddlStateLinkID', 'Delhi');
  await app.fill('#txtPostalCode', '110001');
  // Delhi test GSTIN
  await app.fill('#txtGSTNo', '07AAACQ0071A1Z5');
  await app.click('#txtOpeningBalance');
  await app.press('Control+a');
  await app.fill('#txtOpeningBalance', '1000');
  await app.select('#ddlIsDebitCredit', 'Dr');
  await app.fill('#txtCreditDays', '30');
  await app.fill('#txtMobile', '{{mobile}}', { saveAs: 'mob1' });
  await app.fill('xpath=//label[contains(normalize-space(),"WhatsApp")]/following::input[1]', '{ctx.mob1}', { optional: true });
  // Save
  await app.press('F10');
  await app.sleep(2);
  // Opening bill-by-bill window, if shown
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.click('#btn-Save', { optional: true });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Search QA_CustFull_071_{now}
  await app.fill('input[placeholder="Search here.."]', 'QA_CustFull_071_{now}');
  await app.sleep(3);
  // Ledger row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_CustFull_071_{now}"]]');
  // Edit/F3 on the row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_CustFull_071_{now}"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('GST Applicable');
  await app.sleep(2);
  await app.assertValue('#txtlegername', 'QA_CustFull_071_{now}');
  await app.assertValue('#ddlStateLinkID', 'Delhi');
  await app.assertValue('#txtPostalCode', '110001');
  await app.assertValue('#txtGSTNo', '07AAACQ0071A1Z5');
  // may show 1000.00
  await app.assertValue('#txtOpeningBalance', '1000');
  await app.assertValue('#ddlIsDebitCredit', 'Dr');
  await app.assertValue('#txtCreditDays', '30');
  await app.assertValue('#txtMobile', '{ctx.mob1}');
  // PAN from GSTIN 3-12
  await app.assertValue('#txtPANNo', 'AAACQ0071A', { optional: true });
  await app.screenshot('TC_MSTR_071');
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Create Party
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  // Account Group
  await app.click('#drpAccountGroup');
  await app.press('Control+a');
  await app.press('S');
  await app.press('u');
  await app.press('n');
  await app.press('d');
  await app.press('r');
  await app.press('y');
  await app.press(' ');
  await app.press('C');
  await app.press('r');
  await app.sleep(2.5);
  // Sundry Creditors
  await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="Sundry Creditors"]');
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', 'Sundry Creditors');
  // Supplier default side Cr
  await app.assertValue('#ddlIsDebitCredit', 'Cr');
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    // Ledger list (Alt+L)
    await app.press('Alt+l', { optional: true });
    await app.waitText('Ledger Master', { optional: true });
    await app.sleep(3);
    await app.fill('input[placeholder="Search here.."]', 'QA_CustFull_071_{now}', { optional: true });
    await app.sleep(3);
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_CustFull_071_{now}"]]', { optional: true });
    // Delete (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_CustFull_071_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
