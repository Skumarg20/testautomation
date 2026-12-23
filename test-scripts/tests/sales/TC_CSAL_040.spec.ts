// TC_CSAL_040: Item discount 1 above the item's maximum discount is capped or refused
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, discount, negative, passed
// Preconditions:
//   - Data: item with Maximum Discount 10% in item master
//   - Manual steps: Sale > Bill -> item -> Disc 1 = 15
//   - KB: sales-purchase/01-feature-inventory 'MaximumDiscount cap (A17) yes (discount1 only)'; transaction-flow.md (Maximum_Discount > 0 && Maximum_Discount < discount1 over-discount check at save, skipped for drafts; re-checked)
//   - Open question: re-checked KB - code shows a save-time over-discount check (refusal, not a cap; skipped for drafts) but no message text and no design doc; is refusal at save the intended behaviour?
//   - Data: QA_Item_NonGST (Sale Rate 50, Advance Info ticked); Max Disc% set to 10 by the steps and put back to 0 at the end (always steps)
//   - Disc 2 column is off in this company (not checked)
// Expected:
//   - Disc 1 cannot exceed 10%; Disc 2 is not capped
// Destructive: yes
// spec-hash: c6702134a4e4a889
import { test, expect } from '../../lib/fixtures';

test('Item discount 1 above the item\'s maximum discount is capped or refused → in QA Computer Hardware → save → pick QA_Item_NonGST → Disc 1 cannot exceed 10%; Disc 2 is not capped', { tag: ['@TC_CSAL_040', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_040', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Computer Hardware');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Item list
  await app.press('Alt+i');
  await app.waitText('QA_Item_NonGST');
  await app.sleep(2);
  // Focus the row of QA_Item_NonGST (Edit acts on the focused row)
  await app.click('xpath=//div[@role="row"]//div[@col-id="Product"][normalize-space()="QA_Item_NonGST"]');
  await app.sleep(1);
  // Edit/F3
  await app.press('F3');
  await app.waitText('Max Disc%');
  await app.sleep(2);
  await app.assertValue('#txtProduct', 'QA_Item_NonGST');
  // Advance Info is ticked on this item (Max Disc% editable)
  await app.assertVisible('#moreInfo:checked');
  // Max Disc%
  await app.click('#txtMaximumDiscount');
  await app.press('Control+a');
  // Max Disc% 10
  await app.fill('#txtMaximumDiscount', '10');
  await app.press('Tab');
  await app.assertValue('#txtMaximumDiscount', '10.000');
  // Save the item
  await app.press('F10');
  // Back on the item list
  await app.waitText('QA_Item_NonGST');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(3);
  // New Sale Bill
  await app.press('Alt+n');
  await app.sleep(5);
  await app.waitText('Select Party');
  await app.sleep(1);
  // Party QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_NonGST', { insideModal: true });
  await app.waitText('QA_Item_NonGST');
  await app.sleep(2);
  // Pick QA_Item_NonGST (Sale Rate 50)
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_NonGST (Sale Rate 50)' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-discount1-0' });
  // Disc 1 % 15 (above the item's Max Disc 10)
  await app.fill('#txt-discount1-0', '15', { insideModal: true });
  await app.assertValue('#txt-discount1-0', '15');
  await app.press('Enter', { target: '#txt-discount1-0' });
  // App warns about the item's maximum discount
  await app.waitText('Item Maxdiscount 10!');
  await app.sleep(1.5);
  // Disc 1 % is capped to 10.000
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1"][contains(normalize-space(.),"10.000")]');
  // Invoice Value 45.000 (50 - 10%), not 42.500
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"45.000")]');
  await app.screenshot('TC_CSAL_040');
  await app.cleanup(async () => {
    // Esc: leave the bill (or close a popup/panel)
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of a new empty bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('role=button:Esc Close', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Second bill tab, if any
    await app.click('role=button:Esc Close', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    // On the dashboard
    await app.waitText('Net Sale');
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Item list
    await app.press('Alt+i');
    await app.waitText('QA_Item_NonGST');
    await app.sleep(2);
    // Focus the row of QA_Item_NonGST (Edit acts on the focused row)
    await app.click('xpath=//div[@role="row"]//div[@col-id="Product"][normalize-space()="QA_Item_NonGST"]');
    await app.sleep(1);
    // Edit/F3
    await app.press('F3');
    await app.waitText('Max Disc%');
    await app.sleep(2);
    await app.assertValue('#txtProduct', 'QA_Item_NonGST');
    // Advance Info is ticked on this item (Max Disc% editable)
    await app.assertVisible('#moreInfo:checked');
    // Max Disc%
    await app.click('#txtMaximumDiscount');
    await app.press('Control+a');
    // Max Disc% 0
    await app.fill('#txtMaximumDiscount', '0');
    await app.press('Tab');
    await app.assertValue('#txtMaximumDiscount', '0.000');
    // Save the item
    await app.press('F10');
    // Back on the item list
    await app.waitText('QA_Item_NonGST');
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(3);
  });
});
