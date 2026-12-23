// TC_SALE_345: Wrong barcode typed in the barcode cell
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, negative, trade:garment, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/sales-invoice.md SI-15 (LIVE)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - Alert dialog "Barcode Not Available"
// spec-hash: f54184463f91745e
import { test, expect } from '../../lib/fixtures';

test('Wrong barcode typed in the barcode cell → in QA Garment → open Sale Bill → Alert dialog "Barcode Not Available"', { tag: ['@TC_SALE_345', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_345', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Type a barcode that does not exist (9997)
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('7');
  await app.press('Enter');
  // Alert! Barcode Not Available
  await app.waitText('Barcode Not Available');
  await app.assertText('Alert!');
  await app.screenshot('TC_SALE_345');
  await app.clickText('OK', { insideModal: true });
  await app.sleep(1);
  // No item is added
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and normalize-space(.)=""]');
  // Leave the bill
  await app.press('Alt+h');
  await app.sleep(2);
});
