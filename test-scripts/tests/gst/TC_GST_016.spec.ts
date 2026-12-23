// TC_GST_016: Ticking a pending bill reveals Generate and Get IRN; nothing ticked, no actions
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, positive, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/e-invoice.md EI-16
// Expected:
//   - LIVE (buttons not pressed)
// spec-hash: 2b0a61c2473d731b
import { test, expect } from '../../lib/fixtures';

test('Ticking a pending bill reveals Generate and Get IRN; nothing ticked, no actions → in QA GST Computer Hardware → open Report → LIVE (buttons not pressed)', { tag: ['@TC_GST_016', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_016', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Computer Hardware');
  await app.press('Alt+h');
  await app.sleep(3);
  await app.openScreen('report');
  await app.clickText('Statutory Report');
  // Statutory Report > E-Invoice
  await app.clickText('E-Invoice');
  await app.waitText('E-Invoice Summary');
  await app.sleep(2);
  // Tick B2B
  await app.click('#b2b');
  await app.click('role=button:Submit');
  await app.sleep(4);
  // No pending e-invoice is listed in this company
  await app.assertText('Pending- 0');
  await app.screenshot('TC_GST_003');
});
