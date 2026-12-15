// TC_SALE_287: MOP zero payment
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-119 (Ajay row 119)
//   - Group: Payment (MOP)
//   - Manual steps: Open MOP → enter zero
//   - Needs: any trade
//   - Settings: Control Room > Sale > Mode of Payment required in Sale = Yes (found Yes; steps set it)
// Expected:
//   - System should handle according to configuration
// Destructive: yes
// spec-hash: ff4063e953e704b3
import { test, expect } from '../../lib/fixtures';

test('MOP zero payment → in QA Automobile → set Mode of Payment required in Sale = Yes → open Sale Bill → pick QA_Item_GST5 → save → System should handle according to configuration', { tag: ['@TC_SALE_287', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_287', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Automobile', { preconds: ['Mode of Payment required in Sale = Yes'] });
  // Precondition: Mode of Payment required in Sale = Yes
  await app.ensureSetting('Mode of Payment required in Sale = Yes', { optionalEnv: true });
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
  // Enter zero payment for Cash Account
  await app.fill('.modal.show #txt-amount-0 >> nth=0', '0', { insideModal: true });
  await app.sleep(2);
  // Try to save with zero payment
  await app.click('role=button:SAVE', { insideModal: true });
  // Cash bill refuses a zero payment
  await app.waitText('In Cash Bill, Tender Amount Should Not Be Less Than Billing Amount');
  await app.screenshot('TC_SALE_287_8808');
  // MOP window stays open, bill not saved
  await app.assertVisible('xpath=//*[normalize-space()="Mode Of Payment"]');
  // Close the MOP window
  await app.press('Escape');
  await app.sleep(2);
  // Close the bill (Esc Close button)
  await app.click('xpath=//button[contains(.,"Close") and contains(.,"Esc")]');
  await app.sleep(2);
  // Exit without saving
  await app.click('#btnYes', { insideModal: true });
  // The bill is cleared to a new empty bill
  await app.waitText('Select Party');
  await app.sleep(2);
  // Close the party window
  await app.press('Escape');
  await app.sleep(2);
  // Close the empty bill
  await app.press('Escape');
  await app.waitText('Net Sale');
});
