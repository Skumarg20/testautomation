// TC_SALE_195: Zero-rate warning OFF
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-173 (Ajay row 173)
//   - Group: Settings toggles
//   - Manual steps: Disable indication → sell at zero
//   - Needs: changes tenant settings, xdist group
//   - Settings: Control Room > Sale > Indicate if Billing Rate is Zero = No (steps set it and put it back to Indicate On Item)
// Expected:
//   - Warning should not appear
// Destructive: yes
// spec-hash: 4ebd6a24fbebe34e
import { test, expect } from '../../lib/fixtures';

test('Zero-rate warning OFF → in QA Automobile → set Indicate if Billing Rate is Zero #1 = No → open Sale Bill → save → set Indicate if Billing Rate is Zero #1 = Indica… → Warning should not appear', { tag: ['@TC_SALE_195', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_195', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Automobile', { preconds: ['Indicate if Billing Rate is Zero = No'] });
  // Precondition: Indicate if Billing Rate is Zero = No
  await app.ensureSetting('Indicate if Billing Rate is Zero = No', { optionalEnv: true });
  // Dashboard (Alt+H)
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  // Sale: Indicate if Billing Rate is Zero #1 = No
  await app.setSetting('Indicate if Billing Rate is Zero #1 = No');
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
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  // Pick it from the item list
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick it from the item list' });
  await app.sleep(4);
  // Line 1 is QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST12")]');
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(2);
  // Rate 0
  await app.fill('#txt-salePurchaseRate-0', '0', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(3);
  // No zero-rate warning on the line
  await app.assertNoText('Are you sure you want to go with 0 rate?');
  // Disc 0
  await app.press('Enter');
  await app.sleep(2);
  // Invoice value 0
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"0.00")]');
  // Save
  await app.press('F10');
  await app.sleep(4);
  // No zero-rate warning on save
  await app.assertNoText('has rate value 0');
  await app.screenshot('TC_SALE_195_8808');
  // Save (amount 0)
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
  // Newest bill saved with 0.00
  await app.assertVisible('xpath=(//div[@role="row"][.//div[@col-id="entryNo" and string-length(normalize-space())=7]])[last()][.//div[@col-id="totaliteminvoice" and normalize-space(translate(.," "," "))="0.00"]]');
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  // Put the setting back
  await app.setSetting('Indicate if Billing Rate is Zero #1 = Indicate On Item');
});
