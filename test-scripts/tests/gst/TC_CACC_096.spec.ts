// TC_CACC_096: Sale bill above Rs 50,000 alerts for e-way bill when the alert setting is on
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: trade:all, gst, eway, settings, passed
// Preconditions:
//   - Settings: Control Room > If bill amount > Rs 50,000.00 = Alert (crawl: Alert on chemist)
//   - Open question: re-checked KB - registry 4076 only; alert text not found.
//   - KB: registry setting 4076 'If bill amount > Rs 50,000.00' (re-checked)
// Expected:
//   - Saving a bill above 50,000 shows Alert: Bill amount is more than 50000 Want to generate E-way Bill ? (Yes / Later); Later saves the bill
// Destructive: yes
// spec-hash: aa276512ecd3a8c5
import { test, expect } from '../../lib/fixtures';

test('Sale bill above Rs 50,000 alerts for e-way bill when the alert setting is on → in QA GST Grocery → save → Saving a bill above 50,000 shows Alert: Bill amount is more than 5000…', { tag: ['@TC_CACC_096', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_096', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA GST Grocery', { preconds: ['000.00 = Alert'] });
  // Precondition: 000.00 = Alert
  await app.ensureSetting('000.00 = Alert', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Control Room: If bill amount > Rs 50,000.00 = Alert
  await app.assertSetting('If bill amount > Rs 50,000.00 = Alert');
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Party list opens
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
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
  // Qty 420
  await app.press('4');
  await app.press('2');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Rate: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Bill above 50,000
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 50,400.00"]');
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
  // Alert: 'Bill amount is more than 50000 Want to generate E-way Bill ?'
  await app.waitText('Bill amount is more than 50000');
  await app.screenshot('TC_CACC_096');
  // Later (no e-way bill)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()=\'Later\']', { insideModal: true });
  // Bill saved
  await app.waitText('Select Format');
  await app.press('Escape');
  await app.waitText('Select Party');
  await app.press('Escape');
  await app.sleep(1.5);
});
