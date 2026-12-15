// TC_CSAL_007: New party can be created from the Select Party window and is selected in the bill
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, masters, passed
// Preconditions:
//   - Manual steps: Sale > Bill > Create -> Party Name -> Select Party window -> Create -> name QA_NewParty, group Sundry Debtors -> Save
//   - KB: careportal:303383
//   - QA Grocery bill panel 'Ask Party in Retail Billing' = Don't Ask (party fixed on Cash Account, no Select Party window); steps set 'Ask on Spacebar' and put Don't Ask back
//   - Creates one ledger per day: QA_NewPty_<date> (Sundry Debtors, station Others, mobile 9999999902); a second run on the same day hits the duplicate name. Also created while exploring: QA_NewParty
// Expected:
//   - Create Ledger window opens from the Select Party window
//   - After save the new ledger QA_NewParty is available (and selectable) in the bill
// Destructive: yes
// spec-hash: de4dd4432947ab1f
import { test, expect } from '../../lib/fixtures';

test('New party can be created from the Select Party window and is selected in the bi… → in QA Grocery → pick QA_NewPty_ → save → Create Ledger window opens from the Select Party window', { tag: ['@TC_CSAL_007', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_007', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Grocery');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  // Ask Party in Retail Billing = Ask on Spacebar
  await app.select('#txtaskpartyinretailbilling', 'Ask on Spacebar');
  await app.sleep(2);
  await app.press('Escape');
  await app.sleep(3);
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Space', { target: '[formcontrolname="ledgerName"]' });
  await app.waitText('Select Party');
  await app.sleep(2);
  // Create/F2 in the Select Party window
  await app.press('F2', { target: 'input#SearchBox', note: 'Create/F2 in the Select Party window' });
  // Create Ledger window opens
  await app.waitText('Create Ledger');
  await app.sleep(2);
  // New party name
  await app.fill('#txtlegername', 'QA_NewPty_{today}', { insideModal: true });
  // Group Sundry Debtors
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  await app.click('#ddlstation', { insideModal: true });
  await app.fill('#ddlstation', 'Oth', { insideModal: true });
  await app.sleep(2);
  // Station Others
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { insideModal: true });
  // Mobile (mandatory)
  await app.fill('#txtMobile', '{{mobile}}', { insideModal: true, saveAs: 'mob_1' });
  // Save
  await app.press('F10', { target: '#txtMobile' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Close the (cleared) Create Ledger window
  await app.press('Escape');
  await app.waitText('Are you sure you want to close?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  // Find the new party
  await app.fill('input#SearchBox', 'QA_NewPty_{today}', { insideModal: true });
  await app.sleep(2);
  // Select it (top match)
  await app.press('Enter', { target: 'input#SearchBox', note: 'Select it (top match)' });
  await app.sleep(3);
  // New party is selected in the bill
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_NewPty_{today}');
  await app.screenshot('TC_CSAL_007');
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  // Ask Party in Retail Billing = Don't Ask
  await app.select('#txtaskpartyinretailbilling', 'Don\'t Ask');
  await app.sleep(2);
  await app.press('Escape');
  await app.sleep(3);
  // Leave the bill
  await app.press('Alt+h');
  await app.sleep(3);
});
