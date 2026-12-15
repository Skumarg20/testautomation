// TC_SALE_120: Verify Update Changed Discount under all the given conditions
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-076 (Sale checklist row 76)
//   - Group: Discount and scheme
//   - Needs: any trade
//   - Settings: Update Changed Discount #1 = Ask (as found), Mode of Payment required in Sale = Yes
// Expected:
//   - Update Changed Discount = Ask: changing a line discount asks Don't Store / Product Special / Agency List; Don't Store keeps the new discount for this bill only (100 - 10% = 90.00)
// spec-hash: 00952a7afaa49aad
import { test, expect } from '../../lib/fixtures';

test('Verify Update Changed Discount under all the given conditions → in QA Pharma Distribution → open Dashboard → Update Changed Discount = Ask: changing a line discount asks Don\'t St…', { tag: ['@TC_SALE_120', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_120', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Update Changed Discount #1 = Ask', 'Mode of Payment required in Sale = Yes'] });
  // Precondition: Update Changed Discount #1 = Ask
  await app.ensureSetting('Update Changed Discount #1 = Ask', { optionalEnv: true });
  // Precondition: Mode of Payment required in Sale = Yes
  await app.ensureSetting('Mode of Payment required in Sale = Yes', { optionalEnv: true });
  await app.openScreen('dashboard');
  await app.assertSetting('Update Changed Discount #1 = Ask');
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
  // Pick QA_Party_MH
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_MH"]', { insideModal: true, note: 'Pick QA_Party_MH' });
  await app.press('Enter');
  await app.waitText('Pending Orders of QA_Party_MH');
  // Skip pending orders
  await app.press('Escape');
  await app.waitText('Pending Quotation');
  // Skip pending quotations
  await app.press('Escape');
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
  await app.sleep(4);
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST5"]');
  // Take the item
  await app.press('Enter');
  await app.waitText('Closing Qty.');
  // Take batch QAB5
  await app.press('Enter', { note: 'Take batch QAB5' });
  await app.assertVisible('#txt-quantity-0');
  // Let the Last Deal panel load
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  // Quantity 2 x 50 = 100
  await app.press('2', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // Quantity 2 taken
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"2.00")]');
  // 2 x 50 = 100
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"100.00")]');
  // Disc 1.% of the line
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="discount1"]');
  await app.press('Control+A');
  // Discount 10%
  await app.press('1');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(2);
  // Ask: the app asks whether to store the changed discount
  await app.waitText('Don\'t Store');
  await app.screenshot('TC_SALE_120');
  // Don't Store: only this bill
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Don\'t Store"]', { insideModal: true });
  await app.sleep(2);
  // Discount 10% applied
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1" and contains(.,"10.00")]');
  // Invoice 100 - 10% = 90.00
  await app.assertText('90.00');
  // Back to the dashboard
  await app.press('Alt+H');
  // Transaction data will be loss: Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
});
