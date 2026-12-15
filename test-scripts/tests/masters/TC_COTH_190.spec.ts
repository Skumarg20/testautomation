// TC_COTH_190: Daily flow 19: item and party created during billing appear in masters and reports
// Source YAML: test-cases/trades/common_other_e2e.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, e2e, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: inside a sale bill create a new party and a new item (F2 in the lists) -> save the bill
// Expected:
//   - Both appear in Ledger list and Item list with the entered details; the bill uses them
// Destructive: yes
// spec-hash: af55919489d07f48
import { test, expect } from '../../lib/fixtures';

test('Daily flow 19: item and party created during billing appear in masters and repo… → in QA GST Billing General → save → Both appear in Ledger list and Item list with the entered details; th…', { tag: ['@TC_COTH_190', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_190', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.select('#txtaskpartyinretailbilling', 'Ask on Spacebar');
  await app.sleep(2);
  await app.press('Escape');
  await app.sleep(3);
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Space', { target: '[formcontrolname="ledgerName"]' });
  await app.waitText('Select Party');
  await app.sleep(2);
  // Create in party list
  await app.press('F2', { target: 'input#SearchBox' });
  // window over the bill
  await app.waitText('Create Ledger');
  await app.sleep(2);
  await app.fill('#txtlegername', 'QA_NEWP_190_{now}', { insideModal: true });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  await app.click('#ddlstation', { insideModal: true });
  await app.fill('#ddlstation', 'Oth', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { insideModal: true });
  await app.fill('#txtMobile', '{{mobile}}', { insideModal: true, saveAs: 'mob1' });
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.fill('input#SearchBox', 'QA_NEWP_190_{now}', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#SearchBox', optional: true });
  await app.sleep(3);
  // new ledger in Party Name
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_NEWP_190_{now}');
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Select Item');
  await app.sleep(2);
  // Create item
  await app.press('F2', { target: 'input#searchItems' });
  await app.waitText('Create Item');
  await app.sleep(3);
  // Product
  await app.fill('#txtProduct', 'QA_NEWI_190_{now}');
  await app.click('#unit');
  await app.sleep(1);
  await app.press('P');
  await app.press('C');
  await app.press('S');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.press('Enter');
  await app.sleep(1);
  await app.click('#hsn');
  // HSN list
  await app.press('Space');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.click('#taxxCategory');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press(' ');
  await app.press('S');
  await app.press('a');
  await app.press('l');
  await app.press('e');
  await app.press(' ');
  await app.press('-');
  await app.press(' ');
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#taxxCategory', 'GST Sale - 12%');
  await app.click('#txtcompName');
  await app.press('O');
  await app.press('t');
  await app.press('h');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
  // S.Rate 100
  await app.fill('xpath=//label[contains(normalize-space(),"S.Rate")]/following::input[1]', '100', { optional: true });
  // Save item
  await app.press('F10');
  await app.sleep(3);
  await app.click('#btnNo', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems', optional: true });
  await app.sleep(3);
  // batch/MRP line
  await app.press('Enter', { optional: true, note: 'batch/MRP line' });
  // item in the line
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_NEWI_190_{now}")]');
  await app.press('Control+a', { target: '#txt-quantity-0', optional: true });
  await app.fill('#txt-quantity-0', '1', { optional: true });
  await app.press('Enter');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('F10');
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(3);
  // Mode Of Payment SAVE
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { optional: true, insideModal: true });
  // bill saved
  await app.waitText('Select Format');
  await app.press('Escape');
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.click('#aControlRoomSetting', { optional: true });
    await app.waitText('Sale Bill Setting', { optional: true });
    // Ask Party back to Don't Ask
    await app.select('#txtaskpartyinretailbilling', 'Don\'t Ask', { optional: true });
    await app.sleep(2);
    await app.press('Escape');
    await app.sleep(2);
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
  });
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Search QA_NEWP_190_{now}
  await app.fill('input[placeholder="Search here.."]', 'QA_NEWP_190_{now}');
  await app.sleep(3);
  // Ledger row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_NEWP_190_{now}"]]');
  // Edit/F3 on the row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_NEWP_190_{now}"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('GST Applicable');
  await app.sleep(2);
  await app.assertValue('#txtlegername', 'QA_NEWP_190_{now}');
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  await app.assertValue('#txtMobile', '{ctx.mob1}');
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_NEWI_190_{now}');
  await app.sleep(3);
  // Focus the row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_NEWI_190_{now}"]]//div[@col-id="Product"]');
  await app.sleep(1);
  // Edit/F3
  await app.press('F3');
  await app.waitText('Modify Item');
  await app.sleep(2);
  await app.assertValue('#txtProduct', 'QA_NEWI_190_{now}');
  await app.assertValue('#taxxCategory', 'GST Sale - 12%');
  await app.screenshot('TC_COTH_190');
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
  });
});
