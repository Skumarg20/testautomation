// TC_SALE_200: ask sale type at time of billing -no
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-221 (Ajay row 221)
//   - Group: Settings toggles
//   - Manual steps: select no for sale type
//   - Needs: changes tenant settings, xdist group
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
//   - Setting: Ask Sale Type at the time of Billing? (Sale Bill Setting > Advance Setting) = No at the end (the steps switch it to Yes first, then back to No)
// Expected:
//   - sale type should not appear in the header
// Destructive: yes
// spec-hash: 748cfb3878d5165b
import { test, expect } from '../../lib/fixtures';

test('ask sale type at time of billing -no → in QA Garment → open Sale Bill → sale type should not appear in the header', { tag: ['@TC_SALE_200', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_200', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask', 'Advance Setting) = No at the end'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Precondition: Advance Setting) = No at the end
  await app.ensureSetting('Advance Setting) = No at the end', { optionalEnv: true });
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Settings icon on the sale bill
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting');
  // Ask Sale Type at the time of Billing? = Yes
  await app.select('#txtisSaleTypeForBilling', 'Yes');
  // Close the settings panel (applies the setting)
  await app.press('Escape');
  // With Yes the header shows the Type field
  await app.assertVisible('[formcontrolname="billTypeName"]');
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting');
  // Ask Sale Type at the time of Billing? = No
  await app.select('#txtisSaleTypeForBilling', 'No');
  await app.press('Escape');
  // With No the header has no sale Type field
  await app.assertNotVisible('[formcontrolname="billTypeName"]');
  // Party Name / Bill No. / Date are still shown
  await app.assertVisible('[formcontrolname="ledgerName"]');
  await app.screenshot('TC_SALE_200');
});
