// TC_SALE_072: Create Stock Issue and Sale both
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-032 (Stock row 32)
//   - Group: Stock effect
//   - Manual steps: Do stock issue and a bill for same item
//   - Needs: any trade
//   - Data: QA_Item_GST5 opening 50, sale 0000001 (1 pc); steps save stock issue L000001 (3 pcs)
// Expected:
//   - Stock issue and sale bill of the same item both reduce stock; the item register shows both movements and the combined outward quantity
// Destructive: yes
// spec-hash: a44e8228dbc31eea
import { test, expect } from '../../lib/fixtures';

test('Create Stock Issue and Sale both → in QA Billing General → pick QA_Party → pick QA_Party_Debtor → pick QA_Item_GST5 → save → Stock issue and sale bill of the same item both reduce stock; the ite…', { tag: ['@TC_SALE_072', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_072', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Billing General');
  // Sale > Stock Issue (Alt+K)
  await app.press('Alt+K', { note: 'Sale > Stock Issue (Alt+K)' });
  await app.waitText('Challan No.');
  await app.sleep(3);
  // Close any popup, focus Product
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Party name opens Select Party
  await app.fill('[formcontrolname="ledgerName"]', 'QA_Party', { note: 'Party name opens Select Party' });
  await app.waitText('Select Party');
  await app.clickText('QA_Party_Debtor', { insideModal: true });
  // Party QA_Party_Debtor; Select Item opens
  await app.press('Enter', { note: 'Party QA_Party_Debtor; Select Item opens' });
  await app.waitText('Total no of items');
  // Let the item list load
  await app.sleep(2);
  await app.clickText('QA_Item_GST5', { insideModal: true });
  await app.press('Enter');
  // Issue 3
  await app.press('3', { target: '#txt-quantity-0' });
  await app.press('Enter');
  await app.press('Enter');
  await app.press('Enter');
  await app.press('Enter');
  // Save
  await app.press('F10');
  await app.sleep(2);
  // Second F10 (first one stops on Mobile No.)
  await app.press('F10');
  // Saved; Print window opens
  await app.waitText('Select Format');
  // Close the Print window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  // Close the new blank Stock Issue tab (back to dashboard)
  await app.click('xpath=//li[contains(@class,"active")]//span[contains(@class,"tab-close")]', { note: 'Close the new blank Stock Issue tab (back to dashboard)' });
  await app.sleep(3);
  // Item List (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.sleep(2);
  // Select QA_Item_GST5
  await app.click('xpath=//div[@row-index]//div[@col-id="Product" and normalize-space()="QA_Item_GST5"]', { note: 'Select QA_Item_GST5' });
  // Item register
  await app.press('F4');
  await app.waitText('Stock Summary : QA_Item_GST5');
  await app.sleep(2);
  // Sale 0000001: out 1, balance 49
  await app.assertVisible('xpath=//div[@row-index][.//div[@col-id="VoucherType" and contains(.,"Sale")]][.//div[@col-id="OutwardQty" and normalize-space()="1"]]//div[@col-id="closing" and normalize-space()="49"]', { note: 'Sale 0000001: out 1, balance 49' });
  // Stock Issue: out 3, balance 46
  await app.assertVisible('xpath=//div[@row-index][.//div[@col-id="VoucherType" and contains(.,"Issue")]][.//div[@col-id="OutwardQty" and normalize-space()="3"]]//div[@col-id="closing" and normalize-space()="46"]', { note: 'Stock Issue: out 3, balance 46' });
  // Combined outward 4 (1 sale + 3 issue)
  await app.assertVisible('xpath=//div[@row-index][.//div[@col-id="Date" and contains(.,"Grand")]]//div[@col-id="OutwardQty" and normalize-space()="4"]');
  await app.screenshot('TC_SALE_072');
});
