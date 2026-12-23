// TC_SALE_248: Check that no API is called redundantly.
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-043 (Sale checklist row 43)
//   - Group: General
//   - Needs: any trade
// Expected:
//   - Opening a sale bill, choosing the party and adding one item does not repeat API calls: GetLedger, SingleItem, CheckRateAndDiscount, GenerateBillNo and DynamicolumnGet are called at most once; Item list and Ledger list at most twice
// spec-hash: dfe95c4544239eab
import { test, expect } from '../../lib/fixtures';

test('Check that no API is called redundantly. → in QA Automobile → open Sale Bill → pick QA_Item_GST5 → Opening a sale bill, choosing the party and adding one item does not…', { tag: ['@TC_SALE_248', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_248', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Automobile');
  // Dashboard (Alt+H)
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  // Count API calls to GrpcApiSingleItem
  await app.watchRequests('GrpcApiSingleItem');
  // Count API calls to CallGrpcApiGetLedger
  await app.watchRequests('CallGrpcApiGetLedger');
  // Count API calls to CheckRateAndDiscount
  await app.watchRequests('CheckRateAndDiscount');
  // Count API calls to GRPCItemList
  await app.watchRequests('GRPCItemList');
  // Count API calls to GRPCLedgerList
  await app.watchRequests('GRPCLedgerList');
  // Count API calls to GenerateBillNo
  await app.watchRequests('GenerateBillNo');
  // Count API calls to DynamicolumnGet
  await app.watchRequests('DynamicolumnGet');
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
  // Party details fetched once
  await app.assertRequests('CallGrpcApiGetLedger <= 1');
  // Item details fetched once for one line
  await app.assertRequests('GrpcApiSingleItem <= 1');
  // Rate/discount checked once
  await app.assertRequests('CheckRateAndDiscount <= 1');
  // Item list loaded at most twice (open + search)
  await app.assertRequests('GRPCItemList <= 2');
  // Party list loaded at most twice
  await app.assertRequests('GRPCLedgerList <= 2');
  // Bill number generated once
  await app.assertRequests('GenerateBillNo <= 1');
  // Grid columns loaded once
  await app.assertRequests('DynamicolumnGet <= 1');
  await app.screenshot('TC_SALE_248_8808');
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
