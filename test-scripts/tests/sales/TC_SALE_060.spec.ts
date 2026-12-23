// TC_SALE_060: Sale Bill with backdate
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-018 (Stock row 19)
//   - Group: Stock effect
//   - Manual steps: Create bill with past date
//   - Needs: any trade
//   - Setting: Sale BackDate Billing = Yes (changed from No for this case)
//   - Rewritten 2026-11-23: fixed stock figures replaced by read value + the expected change (other tests keep selling/buying the same QA items).
// Expected:
//   - Stock reduced as per past date and reflects in reports
// Destructive: yes
// spec-hash: 4b4724ca5686df7e
import { test, expect } from '../../lib/fixtures';

test('Sale Bill with backdate → in QA Pharma Distribution → set Sale BackDate Billing = Yes → open Dashboard → save → Stock reduced as per past date and reflects in reports', { tag: ['@TC_SALE_060', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_060', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Sale BackDate Billing = Yes'] });
  // Precondition: Sale BackDate Billing = Yes
  await app.ensureSetting('Sale BackDate Billing = Yes', { optionalEnv: true });
  await app.ensureSetting('Sale BackDate Billing = Yes');
  await app.openScreen('dashboard');
  // Shortcut: Sale Bill
  await app.press('Alt+N');
  await app.waitText('Bill No.');
  await app.sleep(2);
  // Cursor on Date, today by default
  await app.assertValue('xpath=//input[starts-with(@id,"txtbillDate")]', '18-11-2026');
  await app.press('Control+A');
  // Back date 10-11-2026
  await app.press('1');
  await app.press('0');
  await app.press('-');
  await app.press('1');
  await app.press('1');
  await app.press('-');
  await app.press('2');
  await app.press('0');
  await app.press('2');
  await app.press('6');
  await app.assertValue('xpath=//input[starts-with(@id,"txtbillDate")]', '10-11-2026');
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Pick QA_Party_Interstate
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true, note: 'Pick QA_Party_Interstate' });
  await app.press('Enter');
  // Only a warning; the back date is kept
  await app.waitText('Date Is Not Matching With Your Computer Date');
  await app.sleep(4);
  // Type QA_Item_GST18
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
  await app.press('1');
  await app.press('8');
  await app.sleep(2);
  // Read the stock now (was: QA_Item_GST18 stock before: 500; the figure drifts as other tests run)
  await app.readValue('xpath=//ngb-modal-window//div[@row-index="0"][.//div[normalize-space()="QA_Item_GST18"]]//div[@col-id="Opening"]', 'stock_0_0', { note: 'Read the stock now (was: QA_Item_GST18 stock before: 500; the figure drifts as other tests run)' });
  // Take the item
  await app.press('Enter');
  await app.waitText('Closing Qty.');
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QAB18"]');
  await app.press('Enter');
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Quantity 2
  await app.press('2');
  await app.press('Enter');
  await app.sleep(1.5);
  // Bill date still 10-11-2026
  await app.assertValue('xpath=//input[starts-with(@id,"txtbillDate")]', '10-11-2026');
  // Save the back-dated bill
  await app.press('F10');
  await app.waitText('Select Format');
  await app.press('Escape');
  // Next new bill
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_MH"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  // Type QA_Item_GST18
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
  await app.press('1');
  await app.press('8');
  await app.sleep(2);
  // Read the stock again (Stock after the back-dated bill: 498)
  await app.readValue('xpath=//ngb-modal-window//div[@row-index="0"][.//div[normalize-space()="QA_Item_GST18"]]//div[@col-id="Opening"]', 'stock_0_1', { note: 'Read the stock again (Stock after the back-dated bill: 498)' });
  // Stock moved by -2 as the case expects (was: Stock after the back-dated bill: 498)
  await app.assertSame('{ctx.stock_0_0} - 2', '{ctx.stock_0_1}', { note: 'Stock moved by -2 as the case expects (was: Stock after the back-dated bill: 498)' });
  await app.screenshot('TC_SALE_060');
});
