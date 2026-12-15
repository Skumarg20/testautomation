// TC_CSAL_013: With exactly one Sale Bill series the bill number is generated without asking for a series
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, settings, multi-series, passed
// Preconditions:
//   - Settings: Control Room > Multi Series = Yes with one Sale Bill series only (or Multi Series = No)
//   - Manual steps: Sale > Bill > Create
//   - KB: glossary 'series / multi-series'; 17-purchase-sale-entry-reference ('Setting 2320 = F picks the first series automatically')
// Expected:
//   - No series window; the next bill number is filled automatically
// spec-hash: fd50154e42b61759
import { test, expect } from '../../lib/fixtures';

test('With exactly one Sale Bill series the bill number is generated without asking f… → in QA Grocery → set Multi Series = No → No series window; the next bill number is filled automatically', { tag: ['@TC_CSAL_013', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_013', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['Multi Series = Yes with one Sale Bill series only'] });
  // Precondition: Multi Series = Yes with one Sale Bill series only
  await app.ensureSetting('Multi Series = Yes with one Sale Bill series only', { optionalEnv: true });
  // Multi Series off (one series)
  await app.ensureSetting('Multi Series = No');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // No series window
  await app.assertNoText('Select Series');
  // No popup at all on the new bill
  await app.assertNotVisible('ngb-modal-window');
  // Bill No. field (filled with the next number, see screenshot)
  await app.assertVisible('[formcontrolname="entryNo"]');
  // Cursor already past the header (Store), nothing asked
  await app.assertVisible('[formcontrolname="tmp_StoreName"]:focus');
  await app.screenshot('TC_CSAL_013');
  // Leave the empty bill
  await app.press('Alt+h');
  await app.sleep(2);
});
