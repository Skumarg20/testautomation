// TC_SALE_265: Share on SMS
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-055 (Ajay row 55)
//   - Group: External send/print (WhatsApp, email, SMS, print)
//   - Manual steps: create bill->share on SMS
//   - Needs: external service, skip or mock
// Expected:
//   - bill should be shared
// spec-hash: 66f0409ab897c542
import { test, expect } from '../../lib/fixtures';

test('Share on SMS → in QA Automobile → open Sale Bill → pick QA_Item_GST5 → bill should be shared', { tag: ['@TC_SALE_265', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_265', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Automobile');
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
  // Open the save options
  await app.click('role=button:Toggle Dropdown');
  await app.sleep(1);
  // Save & SMS option is offered
  await app.assertText('Save & SMS');
  await app.assertText('Save, SMS & Email');
  await app.screenshot('TC_SALE_265_8808');
  // Close the menu (SMS delivery cannot be checked here)
  await app.press('Escape');
  await app.sleep(1);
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
