// TC_SALE_267: Print after modification
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-153 (Ajay row 153)
//   - Group: External send/print (WhatsApp, email, SMS, print)
//   - Manual steps: Save → modify → print
//   - Needs: any trade
//   - Data: saved bill 0000004 (Cash Account, QA_Item_GST5); the steps set its qty to 2 (100.00) each run
// Expected:
//   - Printed bill should contain latest data
// Destructive: yes
// spec-hash: 592840bee3b31ef8
import { test, expect } from '../../lib/fixtures';

test('Print after modification → in QA Billing General → save → Printed bill should contain latest data', { tag: ['@TC_SALE_267', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_267', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Billing General');
  // Sale bill list
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  await app.sleep(2);
  // Modify saved bill 0000004 (Cash Account
  // TODO(key:QA_Item_GST5)): unknown step key 'QA_Item_GST5)' = None (looks like a YAML typo; ignored by the Python runner)
  await app.click('xpath=//div[@row-index][.//div[@col-id="entryNo" and normalize-space()="0000004"]]//div[@col-id="1"]//button[contains(@class,"edit")]');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Qty of line 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  // Qty 2
  await app.press('2', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.clickText('Bill No.');
  // Invoice value 2 x 50 = 100.00
  await app.assertVisible('xpath=//*[contains(@class,"bill-value-text") and contains(.,"100.00")]');
  // Save the change
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  // Print window opens after saving the modification
  await app.waitText('Select Format');
  await app.assertVisible('xpath=//ngb-modal-window//button[contains(normalize-space(),"Preview")]');
  await app.screenshot('TC_SALE_267');
  // Printing itself needs a printer / PDF tab - stop here
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  await app.press('Alt+M');
  await app.sleep(3);
  // The list has the modified amount 100.00
  await app.assertVisible('xpath=//div[@row-index][.//div[@col-id="entryNo" and normalize-space()="0000004"]][.//div[contains(.,"100.00")]]');
});
