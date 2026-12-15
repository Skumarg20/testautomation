// TC_GRBI_177: POS? = No (default for Supermarket and Billing) does not offer the POS billing screen
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, pos, settings, negative, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > POS? = No (CR 4093 default ^^^^^^F for business types 3 and 17)
//   - Manual steps: Open the Sale menu and look for the Point of Sale entry
//   - Open question: which menu entry / route is hidden when POS? = No, and what happens if the POS route is opened directly? Re-check 2026-11-17: careportal:307770 says POS is enabled with Control Room POS = Yes and then Configure; the menu effect of No is not stated; live Billing crawl POS? (select#ddl4093) = No.
//   - KB: registry setting 4093 (stored default F for all business types), careportal:307770
// Expected:
//   - The Point of Sale entry is not offered while POS? = No
// Destructive: yes
// spec-hash: acfb124dfa9f5b78
import { test, expect } from '../../lib/fixtures';

test('POS? = No (default for Supermarket and Billing) does not offer the POS billing… → in QA Grocery → set POS? = No → The Point of Sale entry is not offered while POS? = No', { tag: ['@TC_GRBI_177', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_177', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['POS? = No'] });
  // Precondition: POS? = No
  await app.ensureSetting('POS? = No', { optionalEnv: true });
  // Control Room: POS? is No (default)
  await app.ensureSetting('POS? = No');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Open the Sale menu
  await app.clickText('Sale');
  await app.sleep(2);
  await app.screenshot('TC_GRBI_177_sale_menu');
  // No POS / Point of Sale entry while POS? = No
  await app.assertNotVisible('xpath=//a[normalize-space()="POS" or normalize-space()="Point of Sale"]');
  await app.press('Escape');
  await app.sleep(1);
  await app.press('Alt+H');
});
