// TC_SALE_328: Additional charges amount
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-127 (Ajay row 127)
//   - Group: Additional charges
//   - Manual steps: Add fixed additional charge
//   - Needs: any trade
// Expected:
//   - Charge and total should calculate correctly
// spec-hash: 30ba3840bb9f31fb
import { test, expect } from '../../lib/fixtures';

test('Additional charges amount → in QA Grocery → pick QA_Item_GST12 → pick QA_Add328 → Charge and total should calculate correctly', { tag: ['@TC_SALE_328', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_328', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Grocery');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Click the Product cell of row 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Open the item list from Product cell (row 1)
  await app.press('Enter', { target: '#txt-itemLinkID-0', note: 'Open the item list from Product cell (row 1)' });
  await app.waitText('Select Item');
  await app.sleep(2);
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  // Item found in the list
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]');
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  // MRP window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  // Take the MRP line
  await app.press('Enter');
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  await app.press('1', { target: '#txt-unitToEnteredValue-0' });
  // Quantity 1
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Line 120.00
  await app.press('Enter', { target: '#txt-discount2-0' });
  await app.sleep(1);
  // Customer Name
  await app.fill('[formcontrolname="PatientName"]', 'QA_Add328');
  // Empty row of Additional Details (below CGST/SGST Output)
  await app.click('xpath=//div[@row-index="2"]//div[@col-id="ledgerLinkID"]');
  await app.sleep(1);
  await app.assertVisible('#txt-ledgerLinkID-2:focus');
  // Typing opens the expense ledger list
  await app.press('F', { target: '#txt-ledgerLinkID-2', note: 'Typing opens the expense ledger list' });
  await app.waitText('Select Expense');
  await app.sleep(2);
  await app.fill('input#SearchBox', 'Freight', { insideModal: true });
  await app.sleep(2);
  // Freight - Inward
  await app.press('Enter', { target: 'input#SearchBox' });
  await app.sleep(2);
  // No %
  await app.press('Enter', { target: '#txt-percentage-2' });
  await app.press('Control+a', { target: '#txt-amount-2' });
  await app.press('5', { target: '#txt-amount-2' });
  await app.press('0', { target: '#txt-amount-2' });
  // Fixed charge 50
  await app.press('Enter', { target: '#txt-amount-2' });
  await app.sleep(2);
  // Charge line Freight - Inward 50.00
  await app.assertVisible('xpath=//div[@row-index="2"][.//div[@col-id="ledgerLinkID" and contains(.,"Freight - Inward")]]//div[@col-id="amount" and contains(.,"50.00")]');
  // Invoice Value 170.00 = 120 + 50
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"170.00")]');
  await app.screenshot('TC_SALE_328');
  // Leave the unsaved bill
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
});
