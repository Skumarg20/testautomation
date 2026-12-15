// TC_SALE_310: pat-doc must-no
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-205 (Ajay row 205)
//   - Group: Patient/doctor (chemist)
//   - Manual steps: select pat-doc must to no->skip pat-doc and create bill->save
//   - Needs: chemist account
// Expected:
//   - bill should save
// Destructive: yes
// spec-hash: fbc7d7b43e0f639e
import { test, expect } from '../../lib/fixtures';

test('pat-doc must-no → in QA Chemist → set Patient & Doctor Name Y-must N-not necessary… → open Sale Bill → pick QA_Item_GST12 → save → bill should save', { tag: ['@TC_SALE_310', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_310', createsData: true });
  await app.useCompany('QA Chemist');
  await app.setSetting('Patient & Doctor Name Y-must N-not necessary = No');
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
  // Save (first F10 may stop on Bill Discount)
  await app.press('F10');
  await app.sleep(2);
  // Save again
  await app.press('F10', { unlessText: 'Mode Of Payment' });
  await app.waitText('Mode Of Payment');
  await app.click('role=button:SAVE', { insideModal: true });
  // Saves with blank patient/doctor
  await app.waitText('Sale Bill Saved Successfully');
  await app.assertText('Select Format');
  await app.screenshot('TC_SALE_310');
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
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
    await app.setSetting('Patient & Doctor Name Y-must N-not necessary = Yes');
  });
});
