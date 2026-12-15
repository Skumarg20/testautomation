// TC_GRBI_205: Mode of Payment: deleting a standard (non-custom) row shows 'Invalid Action.'
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:grocery, trade:billing, pos, payment, negative, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > POS? = Yes
//   - Manual steps: POS bill -> Save -> in Mode of Payment select the Cash row -> press Del
//   - KB: pos-counter-sale.md 5.2 (Delete row allowed only for custom rows with no amount, not bill-edit, createledger mode; otherwise AlertMsg.invalidAction 'Invalid Action.', modeofpayment.component.ts:1080-1089)
// Expected:
//   - Alert 'Invalid Action.' and the Cash row stays
// Destructive: yes
// spec-hash: 8edda5d38b736a1a
import { test, expect } from '../../lib/fixtures';

test('Mode of Payment: deleting a standard (non-custom) row shows \'Invalid Action.\' → in QA Grocery → open Sale Pos → pick QA_Item_GST12 → save → Alert \'Invalid Action.\' and the Cash row stays', { tag: ['@TC_GRBI_205', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_205', createsData: true });
  await app.useCompany('QA Grocery', { preconds: ['POS? = Yes'] });
  // Precondition: POS? = Yes
  await app.ensureSetting('POS? = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // POS is one-way: only checked, never set
  await app.assertSetting('POS? = Yes');
  await app.openScreen('sale_pos');
  await app.waitText('POS');
  await app.sleep(3);
  // Pick QA_Item_GST12 from the item list on the right
  await app.clickText('QA_Item_GST12', { note: 'Pick QA_Item_GST12 from the item list on the right' });
  await app.sleep(2);
  // Save opens Mode of Payment
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  await app.sleep(1);
  // Cash row
  await app.click('xpath=//ngb-modal-window//input[@id="txt-amount-0"]', { insideModal: true });
  await app.press('Delete');
  // AlertMsg.invalidAction
  await app.waitText('Invalid Action.');
  await app.clickText('Ok', { optional: true, insideModal: true });
  // Cash row stays
  await app.assertVisible('xpath=//ngb-modal-window//input[@id="txt-amount-0"]');
  await app.screenshot('TC_GRBI_205');
  await app.press('Escape');
  await app.sleep(1);
  await app.press('Escape');
  await app.clickText('Yes', { optional: true, insideModal: true });
});
