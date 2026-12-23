// TC_CSAL_048: Inclusive item with cess - taxable = amount x 100 / (100 + GST% + cess%)
// Source YAML: test-cases/trades/common_sale.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: gst   Priority: p1   Category: CORE
// Tags: trade:all, gst, calculation
// Preconditions:
//   - Settings: Calculation Type in Sale = Inclusive
//   - Data: item GST 28% + cess 12%, rate 140 qty 1
//   - KB: calculation-parity.md 11a; sales-purchase/08 B1; kb note 'How the sale bill screen works' (taxable = (amt - cess) x 100 / (100 + tax% + cess%))
// Expected:
//   - Taxable 100.00, GST 28.00 (CGST 14 + SGST 14 local), cess 12.00, line total 140.00
// Destructive: yes
// Sources:
//   - calculation-parity.md 11a; kb note 'How the sale bill screen works' (taxable = (amt - cess) x 100 / (100 + tax% + cess%))
//   - test-scripts/tests/gst/TC_CSAL_049.spec.ts (Inclusive sale bill in QA GST Chemist, passed)
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Inclusive item with cess → in QA GST Chemist → Calculation Type in Sale = Inclusive → sale bill item GST 28% + cess 12%, rate 140 qty 1 → taxable 100.00 (140 x 100 / 140), CGST 14.00, SGST 14.00, cess 12.00, total 140.00', { tag: ['@TC_CSAL_048', '@p1', '@gst'] }, async ({ app }) => {
  test.fixme(true, 'No QA item has GST 28% + cess 12% (none is listed in the QA data or used by any spec); the cess item must be created first.');
  app.meta({ id: 'TC_CSAL_048', createsData: true });
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.ensureSetting('Calculation Type in Sale #1 = Inclusive');
  // 140 x 100 / (100 + 28 + 12) = 100.00; CGST 14.00 + SGST 14.00; cess 12% of 100 = 12.00; 100 + 28 + 12 = 140.00
  await app.press('Alt+n');
  await app.waitText('Select Party');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
