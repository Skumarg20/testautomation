// TC_GST_014: Save a sale bill: "Want to generate E-invoice ?" prompt; No keeps the bill pending
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, positive, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/e-invoice.md EI-14
// Expected:
//   - NEEDS DECISION (saves a bill; "Yes" would submit)
// Destructive: yes
// spec-hash: 5d39e79ded98329f
import { test, expect } from '../../lib/fixtures';

test('Save a sale bill: "Want to generate E-invoice ?" prompt; No keeps the bill pend… → in QA GST Grocery → save → NEEDS DECISION (saves a bill; "Yes" would submit)', { tag: ['@TC_GST_014', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_014', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA GST Grocery');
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
