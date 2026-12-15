// TC_SALE_050: Delete Sale Bill
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-008 (Stock row 9)
//   - Group: Stock effect
//   - Manual steps: Delete bill after save
//   - Needs: any trade
//   - Data: QA_Party_Debtor, QA_Item_GST18 (stock 49); the steps create and delete one bill of 200.00
//   - Rewritten 2026-11-23: fixed stock figures replaced by read value + the expected change (other tests keep selling/buying the same QA items).
// Expected:
//   - Deleting a saved sale bill restores the item stock in full (49 -> 47 after the sale, back to 49 after delete)
// Destructive: yes
// spec-hash: ffa3c246ba32984a
import { test, expect } from '../../lib/fixtures';

test('Delete Sale Bill → in QA Billing General → pick QA_Item_GST18 → open Sale Bill → pick QA_Party → pick QA_Party_Debtor → save → Deleting a saved sale bill restores the item stock in full (49 -> 47…', { tag: ['@TC_SALE_050', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_050', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Billing General');
  // Item List (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('placeholder=Search here..', 'QA_Item_GST18');
  await app.sleep(2);
  // Read the stock now (was: Stock before: 49; the figure drifts as other tests run)
  await app.readValue('xpath=//div[@row-index][.//div[@col-id="Product" and normalize-space()="QA_Item_GST18"]]//div[@col-id="Opening"]', 'stock_0_0', { note: 'Read the stock now (was: Stock before: 49; the figure drifts as other tests run)' });
  // New sale bill
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup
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
  await app.clickText('QA_Item_GST18', { insideModal: true });
  await app.press('Enter');
  // Qty 2
  await app.press('2', { target: '#txt-quantity-0' });
  await app.press('Enter');
  await app.press('Enter');
  await app.press('Enter');
  // Save
  await app.press('F10');
  await app.sleep(2);
  // Second F10 (first one stops on Mobile No.)
  await app.press('F10');
  await app.waitText('Sale Bill Saved Successfully');
  // Close the Print window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  // Item List (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('placeholder=Search here..', 'QA_Item_GST18');
  await app.sleep(2);
  // Read the stock again (Stock after the sale: 47)
  await app.readValue('xpath=//div[@row-index][.//div[@col-id="Product" and normalize-space()="QA_Item_GST18"]]//div[@col-id="Opening"]', 'stock_0_1', { note: 'Read the stock again (Stock after the sale: 47)' });
  // Stock moved by -2 as the case expects (was: Stock after the sale: 47)
  await app.assertSame('{ctx.stock_0_0} - 2', '{ctx.stock_0_1}', { note: 'Stock moved by -2 as the case expects (was: Stock after the sale: 47)' });
  // Sale bill list (Alt+M)
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  await app.sleep(2);
  // Three dots on the new bill (amount 200.00)
  await app.click('xpath=//div[@row-index][.//div[contains(.,"200.00")]]//div[@col-id="1"]//button[3]');
  await app.clickText('Delete');
  await app.waitText('Do you want to delete this');
  // Confirm delete
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
  // Bill gone from the list
  await app.assertNotVisible('xpath=//div[@row-index][.//div[contains(.,"200.00")]]');
  // Item List (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('placeholder=Search here..', 'QA_Item_GST18');
  await app.sleep(2);
  // Read the stock again (Stock after deleting the bill: back to 49)
  await app.readValue('xpath=//div[@row-index][.//div[@col-id="Product" and normalize-space()="QA_Item_GST18"]]//div[@col-id="Opening"]', 'stock_0_2', { note: 'Read the stock again (Stock after deleting the bill: back to 49)' });
  // Stock moved by +0 as the case expects (was: Stock after deleting the bill: back to 49)
  await app.assertSame('{ctx.stock_0_0} + 0', '{ctx.stock_0_2}', { note: 'Stock moved by +0 as the case expects (was: Stock after deleting the bill: back to 49)' });
  await app.screenshot('TC_SALE_050');
});
