// TC_SALE_327: Additional charges percentage
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-126 (Ajay row 126)
//   - Group: Additional charges
//   - Manual steps: Add additional charge as %
//   - Needs: any trade
//   - Setting: Cursor wait on Additional Ledgers in Billing = Wait on Tab (Sale bill Settings panel, Basic Setting; already so here, the steps set it)
//   - Data: QA_Item_GST12 rate 100, other-charge ledger 'Freight - Inward'; the bill is closed without saving
// Expected:
//   - A 10% additional charge on a 100.00 bill is 10.00 and the Invoice Value becomes 110.00
// Destructive: yes
// spec-hash: c77b168663e40ba4
import { test, expect } from '../../lib/fixtures';

test('Additional charges percentage → in QA Billing General → A 10% additional charge on a 100.00 bill is 10.00 and the Invoice Val…', { tag: ['@TC_SALE_327', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_327', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Cursor wait on Additional Ledgers in Billing = Wait on Tab'] });
  // Precondition: Cursor wait on Additional Ledgers in Billing = Wait on Tab
  await app.ensureSetting('Cursor wait on Additional Ledgers in Billing = Wait on Tab', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Sale bill Settings icon
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Basic Setting');
  await app.sleep(1);
  // Cursor wait on Additional Ledgers in Billing = Wait on Tab
  await app.select('#txtcursorwaitonadditionaledger', 'Wait on Tab');
  // Apply the setting
  await app.press('Escape');
  await app.sleep(10);
  await app.waitText('QA Billing General');
  await app.sleep(3);
  // Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving (asked only when the bill has data)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Fresh bill with Cursor wait on Additional Ledgers = Wait on Tab
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST12');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('1', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Rate 100
  await app.assertValue('#txt-salePurchaseRate-0', '100');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(2);
  await app.sleep(1);
  // Additional Details: the empty other-charges line
  await app.click('xpath=//*[contains(@id,\'transactionGridAd\')]//div[@row-index=\'2\']//div[@col-id=\'ledgerLinkID\']');
  await app.sleep(1.5);
  // Cursor on the other head
  await app.assertVisible('#txt-ledgerLinkID-2:focus');
  // Open Select Expense
  await app.press('Space', { target: '#txt-ledgerLinkID-2', note: 'Open Select Expense' });
  await app.waitText('Select Expense');
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Freight - Inward"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  // Cursor on the % column
  await app.assertVisible('#txt-percentage-2:focus');
  await app.press('Control+A', { target: '#txt-percentage-2' });
  await app.press('1', { target: '#txt-percentage-2' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-percentage-2' });
  await app.sleep(0.3);
  await app.assertValue('#txt-percentage-2', '10');
  await app.press('Enter', { target: '#txt-percentage-2' });
  await app.sleep(2.5);
  // Charge = 10% of 100.00 = 10
  await app.assertValue('#txt-amount-2', '10');
  // Invoice Value 110.00
  await app.assertVisible('xpath=//*[contains(normalize-space(),"Invoice Value")][contains(normalize-space(),"110.00")]');
  await app.screenshot('TC_SALE_327');
  // Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving (asked only when the bill has data)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
});
