// TC_SALE_245: Check Real time Ledger Balance update
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-032 (Sale checklist row 32)
//   - Group: General
//   - Needs: any trade
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
//   - Data: ledger QA_Party_Bal (Sundry Debtors, station Others, opening balance 1,000.00 Dr) created by the verifier
// Expected:
//   - Selecting the party in a sale bill shows its current balance (1,000.00 Dr); after a 100.00 bill is saved, the next bill for the same party shows 1,100.00 Dr immediately; deleting that bill brings the ledger balance back to 1,000.00 Dr
// Destructive: yes
// spec-hash: 089f35c8cb5074e4
import { test, expect } from '../../lib/fixtures';

test('Check Real time Ledger Balance update → in QA Garment → pick QA_Party_Bal → open Sale Bill → pick QA_Item_GST5 → save → Selecting the party in a sale bill shows its current balance (1,000.0…', { tag: ['@TC_SALE_245', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_245', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.fill('placeholder=Search here..', 'QA_Party_Bal');
  await app.sleep(3);
  // QA_Party_Bal opening balance 1,000.00 Dr (fresh ledger)
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"QA_Party_Bal")][contains(.,"1,000.00 Dr")]', { note: 'QA_Party_Bal opening balance 1,000.00 Dr (fresh ledger)' });
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  // Open the party list
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open the party list' });
  await app.waitText('Select Party');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Bal', { insideModal: true });
  await app.sleep(2);
  // Pick QA_Party_Bal
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and normalize-space(.)="QA_Party_Bal"]', { insideModal: true, note: 'Pick QA_Party_Bal' });
  await app.sleep(3);
  // Bill header Balance: 1,000.00 Dr
  await app.assertVisible('xpath=//span[contains(@class,"blueText") and contains(.,"1,000.00 Dr")]', { note: 'Bill header Balance: 1,000.00 Dr' });
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Item list
  await app.press('Enter');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  // Qty
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  // 2 x 50 = 100
  await app.press('2');
  await app.press('Enter');
  await app.sleep(2);
  // Invoice Value 100.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"100.00")]');
  // Save (credit bill)
  await app.press('F10');
  await app.waitText('Select Format');
  // Close the print popup; a new bill opens
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  // Open the party list
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open the party list' });
  await app.waitText('Select Party');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Bal', { insideModal: true });
  await app.sleep(2);
  // Pick QA_Party_Bal
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and normalize-space(.)="QA_Party_Bal"]', { insideModal: true, note: 'Pick QA_Party_Bal' });
  await app.sleep(3);
  // Real time: Balance is now 1,100.00 Dr (1,000 + 100)
  await app.assertVisible('xpath=//span[contains(@class,"blueText") and contains(.,"1,100.00 Dr")]', { note: 'Real time: Balance is now 1,100.00 Dr (1,000 + 100)' });
  await app.screenshot('TC_SALE_245');
  // Sale bill list
  await app.press('Alt+m');
  // Leave the unsaved new bill
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('Sale Bill List');
  await app.sleep(3);
  // Clean-up: row menu of the test bill
  await app.click('xpath=(//div[@role="row"][contains(.,"QA_Party_Bal")][contains(.,"100.00")])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  await app.sleep(2);
  // Delete
  await app.click('xpath=(//div[@role="row"][contains(.,"QA_Party_Bal")][contains(.,"100.00")])[1]//a[normalize-space()="Delete"]', { insideModal: true });
  await app.waitText('Do you want to delete this');
  await app.clickText('Yes', { insideModal: true });
  await app.sleep(4);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.fill('placeholder=Search here..', 'QA_Party_Bal');
  await app.sleep(3);
  // After deleting the bill the balance is back to 1,000.00 Dr
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"QA_Party_Bal")][contains(.,"1,000.00 Dr")]', { note: 'After deleting the bill the balance is back to 1,000.00 Dr' });
});
