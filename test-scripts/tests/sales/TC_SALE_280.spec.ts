// TC_SALE_280: Mode of payment
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-039 (Ajay row 39)
//   - Group: Payment (MOP)
//   - Manual steps: enable MOP->create and save bill->add full payment
//   - Needs: changes tenant settings, xdist group
//   - Settings: Control Room > Sale > Mode of Payment required in Sale = Yes (found Yes; steps set it)
// Expected:
//   - full payment should save and status should show paid
// Destructive: yes
// spec-hash: 51b76dd6844a51d1
import { test, expect } from '../../lib/fixtures';

test('Mode of payment → in QA Automobile → set Mode of Payment required in Sale = Yes → open Sale Bill → pick QA_Item_GST5 → save → full payment should save and status should show paid', { tag: ['@TC_SALE_280', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_280', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Automobile', { preconds: ['Mode of Payment required in Sale = Yes'] });
  // Precondition: Mode of Payment required in Sale = Yes
  await app.ensureSetting('Mode of Payment required in Sale = Yes', { optionalEnv: true });
  // Dashboard (Alt+H)
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  // Sale: Mode of Payment required in Sale = Yes
  await app.setSetting('Mode of Payment required in Sale = Yes');
  await app.openScreen('sale_bill');
  // Party window opens on a new bill
  await app.waitText('Select Party');
  await app.sleep(2);
  // Take the first party (Cash Account)
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Open the item list on line 1
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Search QA_Item_GST5
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(3);
  // Pick it from the item list
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick it from the item list' });
  await app.sleep(4);
  // Line 1 is QA_Item_GST5
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST5")]');
  // Qty 2
  await app.fill('#txt-quantity-0', '2', { insideModal: true });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(2);
  // Rate (default)
  await app.press('Enter');
  await app.sleep(2);
  // Disc 0
  await app.press('Enter');
  await app.sleep(2);
  // Invoice value 100
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"100.00")]');
  // Save
  await app.press('F10');
  // Mode of Payment window opens
  await app.waitText('Mode Of Payment');
  // Bill amount 100 is filled in the Cash Account row
  await app.assertText('This is the total amount you need to collect');
  await app.screenshot('TC_SALE_280_8808_mop');
  // Save the full payment
  await app.click('role=button:SAVE', { insideModal: true });
  // Bill saved; Print popup
  await app.waitText('Select Format');
  // Close the Print popup
  await app.press('Escape');
  await app.sleep(2);
  // Close the new bill's party window
  await app.press('Escape');
  await app.sleep(1);
  // Close the empty new bill
  await app.press('Escape');
  await app.waitText('Net Sale');
  // Sale bill list (Alt+M)
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  await app.sleep(4);
  // Newest bill: 100.00, status Paid
  await app.assertVisible('xpath=(//div[@role="row"][.//div[@col-id="entryNo" and string-length(normalize-space())=7]])[last()][.//div[@col-id="Status" and contains(.,"Paid")] and .//div[@col-id="totaliteminvoice" and contains(.,"100.00")]]');
  await app.screenshot('TC_SALE_280_8808');
});
