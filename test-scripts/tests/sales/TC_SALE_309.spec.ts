// TC_SALE_309: pat-doc must-yes
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-204 (Ajay row 204)
//   - Group: Patient/doctor (chemist)
//   - Manual steps: select pat-doc must to yes->skip pat-doc and create bill->save
//   - Needs: chemist account
// Expected:
//   - bill should not save and should show warning
// Destructive: yes
// spec-hash: a6292d2bf9aead6d
import { test, expect } from '../../lib/fixtures';

test('pat-doc must-yes → in QA Chemist → set Patient & Doctor Name Y-must N-not necessary… → open Sale Bill → pick QA_Item_GST12 → save → bill should not save and should show warning', { tag: ['@TC_SALE_309', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_309', createsData: true });
  await app.useCompany('QA Chemist');
  await app.setSetting('Patient & Doctor Name Y-must N-not necessary = Yes');
  await app.openScreen('sale_bill');
  // Click the bill Date (closes the preferences popup)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Opens Select Item
  await app.press('Enter', { note: 'Opens Select Item' });
  await app.waitText('Select Item');
  await app.waitText('QA_Item_GST12');
  await app.clickText('QA_Item_GST12', { insideModal: true });
  await app.waitText('Closing Qty.');
  await app.sleep(2);
  // First batch
  await app.press('Enter', { note: 'First batch' });
  await app.sleep(2);
  // Quantity 1
  await app.fill('#txt-unitToEnteredValue-0', '1');
  await app.press('Enter');
  // Leave the rate cell
  await app.press('Enter');
  await app.sleep(1);
  // Save
  await app.press('F10');
  await app.sleep(2);
  // Save again
  await app.press('F10');
  await app.sleep(3);
  // Bill does NOT save
  await app.assertNoText('Sale Bill Saved Successfully');
  // No print window: no bill no. used
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Select Format")]');
  // Patient still blank
  await app.assertValue('[formcontrolname="PatientName"]', '');
  await app.screenshot('TC_SALE_309');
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
