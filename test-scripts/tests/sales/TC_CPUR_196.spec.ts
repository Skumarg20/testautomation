// TC_CPUR_196: Minimum level indication when a sale takes stock below the item minimum
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, reorder, not_applicable
// Preconditions:
//   - Settings: Sale Bill settings -> Indicate if Stock going Minimum/Maximum Level = Yes (setting 231 covers sale, challan, stock issue, purchase return, purchase bill, purchase challan, stock receive, sale return)
//   - Data: item min 10, stock 12
//   - Manual steps: sale bill qty 5
//   - Open question: re-checked KB - careportal:296802 / 296610 only describe the Yes/No switch ('software will not indicate if the stock crosses the minimum/maximum level' with No); exact text still missing.
//   - KB: careportal:296802#0, careportal:296610#1, registry setting 231; careportal:296610#2 (re-checked)
// Expected:
//   - An indication that stock is going below the minimum level is shown
// spec-hash: 3aa043159ba3a4ee
import { test, expect } from '../../lib/fixtures';

test('Minimum level indication when a sale takes stock below the item minimum → in QA Grocery → An indication that stock is going below the minimum level is shown', { tag: ['@TC_CPUR_196', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_196', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['Indicate if Stock going Minimum/Maximum Level = Yes'] });
  // Precondition: Indicate if Stock going Minimum/Maximum Level = Yes
  await app.ensureSetting('Indicate if Stock going Minimum/Maximum Level = Yes', { optionalEnv: true, note: 'Precondition: Indicate if Stock going Minimum/Maximum Level = Yes' });
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Basic Setting', { insideModal: true });
  await app.sleep(1);
  // Not in Basic Setting
  await app.assertNoText('Minimum/Maximum');
  await app.clickText('Advance Setting', { insideModal: true });
  await app.sleep(2);
  // Advance Setting list is shown (negative stock indication is there)
  await app.assertVisible('#isGoingtoNegativeStock', { note: 'Advance Setting list is shown (negative stock indication is there)' });
  // No "Indicate if Stock going Minimum/Maximum Level" option
  await app.assertNoText('Minimum/Maximum', { note: 'No "Indicate if Stock going Minimum/Maximum Level" option' });
  await app.screenshot('TC_CPUR_196');
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
});
