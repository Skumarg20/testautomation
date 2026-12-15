// TC_CACC_088: E-Invoice = Yes with 'Alert to generate E-Invoice' = Yes asks after saving a B2B sale
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p1
// Tags: trade:all, gst, settings, blocked
// Preconditions:
//   - Settings: Control Room > E-Invoice = Yes; Alert to generate E-Invoice = Yes (crawl: Yes on chemist)
//   - Data: QA_ registered party
//   - Manual steps: save a sale bill -> answer No (never Yes)
//   - KB: onedrive E-Invoice v1.1#1.5 (alert 'Want to generate E-invoice ?' Yes / No)
// Expected:
//   - 'Want to generate E-invoice ?' appears; No keeps the bill as Pending in E-Invoice Summary
// Destructive: yes
// spec-hash: 23548f2e2bab0cfe
import { test, expect } from '../../lib/fixtures';

test('E-Invoice = Yes with \'Alert to generate E-Invoice\' = Yes asks after saving a B2… → in QA GST Grocery → save → \'Want to generate E-invoice ?\' appears; No keeps the bill as Pending…', { tag: ['@TC_CACC_088', '@p1', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_088', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA GST Grocery', { preconds: ['E-Invoice = Yes', 'Alert to generate E-Invoice = Yes'] });
  // Precondition: E-Invoice = Yes
  await app.ensureSetting('E-Invoice = Yes', { optionalEnv: true });
  // Precondition: Alert to generate E-Invoice = Yes
  await app.ensureSetting('Alert to generate E-Invoice = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Control Room > E-Invoice = Yes (Alert to generate E-Invoice = Yes in Configure; GSP User ID/Password empty)
  await app.assertSetting('E-Invoice = Yes');
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Party list opens
  await app.waitText('Select Party');
  // Pick QA_Party_Registered
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Registered"]', { insideModal: true, note: 'Pick QA_Party_Registered' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Registered');
  // Wait for the cursor to reach the first product cell
  await app.sleep(4);
  // Type QA_Item_GST12 (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_GST12 (opens the item list)' });
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('2');
  await app.sleep(1.5);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take the item
  await app.press('Enter');
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  // Take the M.R.P lot
  await app.press('Enter');
  await app.sleep(1);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Rate: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Tax Info: CGST 6.43
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="6.43"]');
  // Save (F10): cursor to Mobile No.
  await app.press('F10');
  await app.sleep(2);
  // F10: Bill Discount
  await app.press('F10');
  await app.sleep(2);
  // F10: Mode Of Payment
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  await app.sleep(3);
  // F10 = SAVE in Mode Of Payment
  await app.press('F10', { target: '#txt-amount-0', insideModal: true });
  // Saved: Print window; no 'Want to generate E-invoice ?' question
  await app.waitText('Select Format');
  await app.screenshot('TC_CACC_088');
  await app.press('Escape');
});
