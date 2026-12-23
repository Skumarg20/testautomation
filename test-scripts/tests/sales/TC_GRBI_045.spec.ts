// TC_GRBI_045: Ask Bill No. setting: Yes waits on Bill No., No skips it, Left Arrow reaches it from Product
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:grocery, settings, keyboard, passed
// Preconditions:
//   - Settings: Control Room > Ask Bill No. = Yes / No / Left Arrow Key (one run each)
//   - Manual steps: Sale > Bill -> select party -> Enter
//   - KB: Sale_Bill_1.0.0.xls#3 Conditions (Bill No.)
// Expected:
//   - Yes: cursor waits on Bill No. after party; No: cursor never goes to Bill No.; Left Arrow: cursor goes to Product but Left Arrow on Product moves to Bill No.
// Destructive: yes
// spec-hash: dfd4518b5747a385
import { test, expect } from '../../lib/fixtures';

test('Ask Bill No. setting: Yes waits on Bill No., No skips it, Left Arrow reaches it… → in QA Grocery → Yes: cursor waits on Bill No. after party; No: cursor never goes to B…', { tag: ['@TC_GRBI_045', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_045', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['Ask Bill No. = Yes / No / Left Arrow Key'] });
  // Precondition: Ask Bill No. = Yes / No / Left Arrow Key
  await app.ensureSetting('Ask Bill No. = Yes / No / Left Arrow Key', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(6);
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Advance Setting', { insideModal: true });
  // Ask Bill No. = Yes
  await app.select('#askBillNo', 'Yes');
  await app.sleep(2);
  await app.assertValue('#askBillNo', 'Yes');
  await app.press('Escape');
  await app.sleep(3);
  // Esc Close the empty bill
  await app.press('Escape');
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Again Esc if a Select Store popup came first
  await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Fresh bill with the new setting
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(7);
  // Party Name (Cash Account)
  await app.click('[formcontrolname="ledgerName"]');
  await app.sleep(1);
  // Enter after the party
  await app.press('Enter', { target: '[formcontrolname="ledgerName"]' });
  await app.sleep(1.5);
  // Yes: cursor waits on Bill No.
  await app.assertVisible('[id^=txtentryNo]:focus');
  await app.screenshot('TC_GRBI_045_yes');
  // Esc Close the empty bill
  await app.press('Escape');
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Again Esc if a Select Store popup came first
  await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(6);
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Advance Setting', { insideModal: true });
  // Ask Bill No. = No
  await app.select('#askBillNo', 'No');
  await app.sleep(2);
  await app.assertValue('#askBillNo', 'No');
  await app.press('Escape');
  await app.sleep(3);
  // Esc Close the empty bill
  await app.press('Escape');
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Again Esc if a Select Store popup came first
  await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Fresh bill with the new setting
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(7);
  // Party Name (Cash Account)
  await app.click('[formcontrolname="ledgerName"]');
  await app.sleep(1);
  // Enter after the party
  await app.press('Enter', { target: '[formcontrolname="ledgerName"]' });
  await app.sleep(1.5);
  // No: cursor skips Bill No. (goes to Store)
  await app.assertVisible('[id^=txtStore]:focus');
  await app.press('Enter');
  await app.sleep(1.5);
  // then Product
  await app.assertVisible('#txt-itemLinkID-0:focus');
  await app.press('ArrowLeft');
  await app.sleep(1.5);
  // No: Left Arrow does not reach Bill No.
  await app.assertNotVisible('[id^=txtentryNo]:focus');
  await app.screenshot('TC_GRBI_045_no');
  // Esc Close the empty bill
  await app.press('Escape');
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Again Esc if a Select Store popup came first
  await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(6);
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Advance Setting', { insideModal: true });
  // Ask Bill No. = OnLeftArrowKey
  await app.select('#askBillNo', 'OnLeftArrowKey');
  await app.sleep(2);
  await app.assertValue('#askBillNo', 'OnLeftArrowKey');
  await app.press('Escape');
  await app.sleep(3);
  // Esc Close the empty bill
  await app.press('Escape');
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Again Esc if a Select Store popup came first
  await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Fresh bill with the new setting
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(7);
  // Party Name (Cash Account)
  await app.click('[formcontrolname="ledgerName"]');
  await app.sleep(1);
  // Enter after the party
  await app.press('Enter', { target: '[formcontrolname="ledgerName"]' });
  await app.sleep(1.5);
  // Left Arrow Key: Enter skips Bill No.
  await app.assertVisible('[id^=txtStore]:focus');
  await app.press('Enter');
  await app.sleep(1.5);
  // cursor on Product
  await app.assertVisible('#txt-itemLinkID-0:focus');
  await app.press('ArrowLeft');
  await app.sleep(1.5);
  // Left Arrow on Product moves to Bill No.
  await app.assertVisible('[id^=txtentryNo]:focus');
  await app.screenshot('TC_GRBI_045_left');
  // Esc Close the empty bill
  await app.press('Escape');
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Again Esc if a Select Store popup came first
  await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(6);
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Advance Setting', { insideModal: true });
  // Ask Bill No. = No
  await app.select('#askBillNo', 'No');
  await app.sleep(2);
  await app.assertValue('#askBillNo', 'No');
  await app.press('Escape');
  await app.sleep(3);
  // Esc Close the empty bill
  await app.press('Escape');
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Again Esc if a Select Store popup came first
  await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
});
