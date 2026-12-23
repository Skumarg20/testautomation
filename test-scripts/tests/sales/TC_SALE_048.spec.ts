// TC_SALE_048: Convert Challan to Bill
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-005 (Stock row 6)
//   - Group: Stock effect
//   - Manual steps: Create Challan → Convert to Bill
//   - Needs: any trade
//   - Setting: Sale Challan = Yes (changed from No for this case; Load Pending Challan = Selection)
//   - Data: QA_Party_Debtor, QA_Item_GST5 batch QAB5
//   - Rewritten 2026-11-23: fixed stock figures replaced by read value + the expected change (other tests keep selling/buying the same QA items).
//   - Setting: Sale BackDate Billing = No (with Yes, the company baseline of QA Pharma Distribution, a new bill/challan starts on the Date field instead of the party list)
// Expected:
//   - No additional stock impact (already deducted)
// Destructive: yes
// spec-hash: d3375e01fd20a974
import { test, expect } from '../../lib/fixtures';

test('Convert Challan to Bill → in QA Pharma Distribution → open Dashboard → save → No additional stock impact (already deducted)', { tag: ['@TC_SALE_048', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_048', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Sale Challan = Yes', 'Load Pending Challan = Selection)', 'Sale BackDate Billing = No'] });
  // Precondition: Sale Challan = Yes
  await app.ensureSetting('Sale Challan = Yes', { optionalEnv: true });
  // Precondition: Load Pending Challan = Selection)
  await app.ensureSetting('Load Pending Challan = Selection)', { optionalEnv: true });
  // Precondition: Sale BackDate Billing = No
  await app.ensureSetting('Sale BackDate Billing = No', { optionalEnv: true });
  await app.openScreen('dashboard');
  // Shortcut: Sale Challan
  await app.press('Alt+C');
  await app.waitText('Challan No.');
  await app.sleep(2);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(4);
  // Type QA_Item_GST5
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('5');
  await app.sleep(2);
  // Read the stock now (was: Stock before the challan: 491; the figure drifts as other tests run)
  await app.readValue('xpath=//ngb-modal-window//div[@row-index="0"][.//div[normalize-space()="QA_Item_GST5"]]//div[@col-id="Opening"]', 'stock_0_0', { note: 'Read the stock now (was: Stock before the challan: 491; the figure drifts as other tests run)' });
  // Take the item
  await app.press('Enter');
  await app.waitText('Closing Qty.');
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QAB5"]');
  await app.press('Enter');
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Quantity 2
  await app.press('2');
  await app.press('Enter');
  await app.sleep(1.5);
  // Save the challan
  await app.press('F10');
  await app.waitText('Select Format');
  await app.press('Escape');
  // A new challan opens
  await app.waitText('Select Party');
  // Close its party list
  await app.press('Escape');
  await app.sleep(2);
  // Shortcut: Sale Bill
  await app.press('Alt+N');
  await app.waitText('Bill No.');
  await app.sleep(2);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  // Pending challan window
  await app.waitText('Pending Challans of QA_Party_Debtor');
  // The challan just saved
  await app.click('xpath=//ngb-modal-window//span[normalize-space()="CH0000003"]', { insideModal: true });
  // Tick it
  await app.press('Space');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.waitText('Pending Challan Item');
  // Load the challan items
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(2);
  // Challan item loaded in the bill
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"2.00")]');
  // Save the bill
  await app.press('F10');
  await app.waitText('Select Format');
  await app.press('Escape');
  // Next new bill
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_MH"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  // Type QA_Item_GST5
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('5');
  await app.sleep(2);
  // Read the stock again (Stock after challan + bill: 489 (the challan took 2; converting it to a bill took nothing more))
  await app.readValue('xpath=//ngb-modal-window//div[@row-index="0"][.//div[normalize-space()="QA_Item_GST5"]]//div[@col-id="Opening"]', 'stock_0_1', { note: 'Read the stock again (Stock after challan + bill: 489 (the challan took 2; converting it to a bill took nothing more))' });
  // Stock moved by -2 as the case expects (was: Stock after challan + bill: 489 (the challan took 2; converting it to a bill took nothing more))
  await app.assertSame('{ctx.stock_0_0} - 2', '{ctx.stock_0_1}', { note: 'Stock moved by -2 as the case expects (was: Stock after challan + bill: 489 (the challan took 2; converting it to a bill took nothing more))' });
  await app.screenshot('TC_SALE_048');
});
