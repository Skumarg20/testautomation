// TC_CSAL_077: Default 'Negative stock allowed' is No for Garment and Mobile companies, Yes for others
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, defaults, stock, blocked
// Preconditions:
//   - Data: fresh company of each trade
//   - Manual steps: Settings > Control Room > search negative
//   - KB: registry setting 151 negativeAllowed (base 1 Yes; business types 8 and 12 = 2 No; 3 = Item wise); business-type-matrix
// Expected:
//   - Garment (8), Mobile (12): No; Billing, Chemist, Pharma, Grocery, Computer, Automobile: Yes
// spec-hash: 89bf66abaf77b120
import { test, expect } from '../../lib/fixtures';

test('Default \'Negative stock allowed\' is No for Garment and Mobile companies, Yes fo… → in QA Grocery → Garment (8), Mobile (12): No; Billing, Chemist, Pharma, Grocery, Comp…', { tag: ['@TC_CSAL_077', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_077', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Grocery');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Basic Setting', { insideModal: true });
  // Grocery: Stock Negative allowed = Yes
  await app.assertValue('#negativeAllowed', 'Yes', { note: 'Grocery: Stock Negative allowed = Yes' });
  await app.screenshot('TC_CSAL_077');
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
});
