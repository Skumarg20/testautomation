// TC_SALE_180: Bill number generation
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-147 (Ajay row 147)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: Create multiple bills consecutively
//   - Needs: any trade
//   - Settings: Mode of Payment required in Sale = Yes (each save goes through the MOP window)
// Expected:
//   - Bill numbers should generate correctly without duplication
// Destructive: yes
// spec-hash: d101319ec80f20b3
import { test, expect } from '../../lib/fixtures';

test('Bill number generation → in QA Automobile → open Sale Bill → pick QA_Item_GST5 → save → Bill numbers should generate correctly without duplication', { tag: ['@TC_SALE_180', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_180', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Automobile', { preconds: ['Mode of Payment required in Sale = Yes'] });
  // Precondition: Mode of Payment required in Sale = Yes
  await app.ensureSetting('Mode of Payment required in Sale = Yes', { optionalEnv: true });
  // Dashboard (Alt+H)
  await app.press('Alt+H');
  await app.waitText('Net Sale');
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
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(2);
  // Rate (default)
  await app.press('Enter');
  await app.sleep(2);
  // Disc 0
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"50.00")]');
  // Save
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Full payment in cash
  await app.click('role=button:SAVE', { insideModal: true });
  // Bill 1 saved; Print popup
  await app.waitText('Select Format');
  // Close the Print popup; a new bill opens
  await app.press('Escape');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Cash Account
  await app.press('Enter');
  await app.sleep(3);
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
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(2);
  // Rate (default)
  await app.press('Enter');
  await app.sleep(2);
  // Disc 0
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"50.00")]');
  // Save
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Full payment in cash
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
  // The two newest bills have consecutive numbers
  await app.assertVisible('xpath=(//div[@role="row"][.//div[@col-id="entryNo" and string-length(normalize-space())=7]])[last()][number(.//div[@col-id="entryNo"]) = number((//div[@role="row"][.//div[@col-id="entryNo" and string-length(normalize-space())=7]])[last()-1]//div[@col-id="entryNo"]) + 1]');
  // No bill number appears twice
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and string-length(normalize-space())=7]]//div[@col-id="entryNo"][normalize-space()=ancestor::div[@role="row"]/following-sibling::div[@role="row"]//div[@col-id="entryNo"]]');
  await app.screenshot('TC_SALE_180_8808');
});
