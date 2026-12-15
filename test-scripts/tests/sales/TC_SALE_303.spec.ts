// TC_SALE_303: Check Profit Calculations in Tab Keys And Alt+F10 Keys.Check Both Profit in Rs And Percentage.
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, app_defect
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-083 (Sale checklist row 83)
//   - Group: Keyboard and navigation
//   - Needs: any trade
//   - Data: QA_Item_GST12 (P.Rate 80, Sale Rate 100); the steps make a Cash Account bill of 1 x 100.00 and close it without saving
// Expected:
//   - Alt+F10 on the product shows Cost 80, Value 100, Profit 20, Net Profit 25.00%
//   - Tab on the product (Item Details > Profit Info) shows the same profit: Net Profit Rs 20.00 and Profit in % 25.00
// Known issue: yes
// spec-hash: 7ee6ec279834d78f
import { test, expect } from '../../lib/fixtures';

test('Check Profit Calculations in Tab Keys And Alt+F10 Keys.Check Both Profit in Rs… → in QA Billing General → Alt+F10 on the product shows Cost 80, Value 100, Profit 20, Net Profi…', { tag: ['@TC_SALE_303', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_303', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill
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
  // Back on the QA_Item_GST12 line (P.Rate 80, S.Rate 100)
  await app.click('xpath=//div[@row-index=\'0\']//div[@col-id=\'itemLinkID\']');
  await app.sleep(1.5);
  // Close the item list if it opened
  await app.press('Escape', { target: 'xpath=(//ngb-modal-window//input)[1]', optional: true });
  await app.sleep(1);
  await app.assertVisible('#txt-itemLinkID-0:focus');
  // Profit window
  await app.press('Alt+F10');
  await app.waitText('Net Profit');
  await app.sleep(1);
  // Alt+F10: Cost 80
  await app.assertVisible('xpath=//*[normalize-space()="Cost"]/following-sibling::*[normalize-space()="80"]');
  // Alt+F10: Profit 20
  await app.assertVisible('xpath=//*[normalize-space()="Profit"]/following-sibling::*[normalize-space()="20"]');
  // Alt+F10: Profit 20 = 25.00% on cost
  await app.assertVisible('xpath=//*[normalize-space()="Net Profit :"]/following-sibling::*[normalize-space()="25.00%"]');
  await app.screenshot('TC_SALE_303_altf10');
  // Close the profit window
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('xpath=//div[@row-index=\'0\']//div[@col-id=\'itemLinkID\']');
  await app.sleep(1.5);
  // Close the item list if it opened
  await app.press('Escape', { target: 'xpath=(//ngb-modal-window//input)[1]', optional: true });
  await app.sleep(1);
  // Tab on the product shows Item Details
  await app.press('Tab', { target: '#txt-itemLinkID-0' });
  await app.waitText('Profit Info');
  await app.sleep(1.5);
  await app.screenshot('TC_SALE_303_tab');
  // Tab: Net Profit Rs 20.00 (same as Alt+F10)
  await app.assertVisible('xpath=//div[@class="row"][div[normalize-space()="Net Profit"]]//span[normalize-space()="20.00"]');
  // Tab: Profit in % 25.00 (same as Alt+F10)
  await app.assertVisible('xpath=//div[@class="row"][div[normalize-space()="Profit in %"]]//span[normalize-space()="25.00"]');
  await app.cleanup(async () => {
    // Close Item Details
    await app.press('Escape', { optional: true });
    // Close the bill
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
    // Exit without saving (asked only when the bill has data)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
