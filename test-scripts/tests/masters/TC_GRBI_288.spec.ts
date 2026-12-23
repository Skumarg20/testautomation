// TC_GRBI_288: Sales Promotions setting is No by default for Grocery and Billing companies and must be switched on
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft, no steps; spec written from the KB, this spec is now the source)
// Module: masters   Priority: p1   Category: SUPPORTING
// Tags: trade:grocery, trade:billing, settings, schemes
// Preconditions:
//   - Settings: Control Room > Sales Promotions (CR 4161) at its default value
//   - Data: the case asks for a fresh Supermarket (BT 17) and a fresh Billing [General] (BT 3) company; the QA companies
//     QA GST Billing General and QA GST Grocery are used instead (their QA baseline of Sales Promotions is No, the same as
//     the code default 'F' for every trade except Garment)
//   - Manual steps: Control Room > Configure -> search 'Sales Promotions' -> read the value -> set Yes -> Esc -> Save
// Expected:
//   - Sales Promotions shows No in both companies before the change (only Garment gets Yes by default)
//   - After setting Yes and saving, the value stays Yes after re-opening Control Room
// Sources: backend/knowledge/control_room.yaml select#ddl4161 'Sales Promotions' (default F; 8 Garment T; qa: gst_grocery No,
//   gst_billing_general No); backend/knowledge/sale.yaml 4161; setting steps copied from test-scripts/tests/masters/TC_GRBI_317.spec.ts
//   and test-scripts/tests/sales/TC_045.spec.ts (ensureSetting, put back by the library after the test)
import { test, expect } from '../../lib/fixtures';

test('Sales Promotions default is No for Billing and Grocery → QA GST Billing General: Control Room shows Sales Promotions = No → QA GST Grocery: Sales Promotions = No → set Yes and save → re-open Control Room → still Yes', { tag: ['@TC_GRBI_288', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_288', createsData: false });
  // Billing [General] company: read the value only
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Default (QA baseline = code default F): No
  await app.assertSetting('Sales Promotions = No');
  // Grocery (Supermarket) company
  await app.useCompany('QA GST Grocery');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.assertSetting('Sales Promotions = No');
  // Switch it on (the library puts it back to No after the test)
  await app.ensureSetting('Sales Promotions = Yes');
  // Re-open the app so Control Room is read again from the server
  await app.reload();
  await app.sleep(4);
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // The saved value is kept
  await app.assertSetting('Sales Promotions = Yes');
  await app.screenshot('TC_GRBI_288');
});
