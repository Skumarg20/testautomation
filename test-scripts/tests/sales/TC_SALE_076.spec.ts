// TC_SALE_076: While Creating a bill for any party, check if any existing sale order, challan, quotation are loading or not
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-024 (Sale checklist row 24)
//   - Group: Stock effect
//   - Needs: any trade
//   - Settings: Sale BackDate Billing = Yes (bill opens on Date; Enter goes to the party)
//   - Data: QA_Party_MH has pending sale order OS000001 and quotation SQ00002 (QA_Item_GST12 x4)
// Expected:
//   - Pending sale orders, quotations and challans of the party are offered when the party is chosen
//   - A ticked quotation loads its items (QA_Item_GST12 x4 @ 100 = 400.00) into the bill
// Destructive: yes
// spec-hash: 318af5ab766d9c06
import { test, expect } from '../../lib/fixtures';

test('While Creating a bill for any party, check if any existing sale order, challan… → in QA Pharma Distribution → open Dashboard → Pending sale orders, quotations and challans of the party are offered…', { tag: ['@TC_SALE_076', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_076', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Sale BackDate Billing = Yes'] });
  // Precondition: Sale BackDate Billing = Yes
  await app.ensureSetting('Sale BackDate Billing = Yes', { optionalEnv: true });
  await app.openScreen('dashboard');
  // Shortcut: Sale Bill
  await app.press('Alt+N');
  await app.waitText('Bill No.');
  await app.sleep(2);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party list loaded
  await app.waitText('QA_Party_MH');
  // Pick QA_Party_MH (has sale order OS000001 and quotation SQ00002 pending)
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_MH"]', { insideModal: true, note: 'Pick QA_Party_MH (has sale order OS000001 and quotation SQ00002 pending)' });
  await app.press('Enter');
  // Pending sale orders load for the party
  await app.waitText('Pending Orders of QA_Party_MH');
  await app.assertVisible('xpath=//ngb-modal-window//span[normalize-space()="OS000001"]');
  // Skip the orders
  await app.press('Escape');
  // Pending quotations load next
  await app.waitText('Pending Quotation');
  await app.assertVisible('xpath=//ngb-modal-window//span[normalize-space()="SQ00002"]');
  await app.click('xpath=//ngb-modal-window//span[normalize-space()="SQ00002"]', { insideModal: true });
  // Tick the quotation
  await app.press('Space');
  // Take it
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  // Items of SQ00002
  await app.waitText('Pending Quotation Item');
  await app.assertText('Quotation No.SQ00002');
  // Load the quotation items
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(3);
  // Quotation item is in the bill
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Quantity 4 as quoted
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"4.00")]');
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"400.00")]');
  await app.screenshot('TC_SALE_076');
  // Back to the dashboard
  await app.press('Alt+H');
  // Transaction data will be loss: Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Dashboard, bill not saved
  await app.waitText('Net Sale');
});
