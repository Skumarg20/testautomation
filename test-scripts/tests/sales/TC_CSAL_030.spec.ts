// TC_CSAL_030: Alt+M opens the Sale Bill list
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, keyboard, passed
// Preconditions:
//   - Manual steps: Dashboard -> Alt+M
//   - KB: careportal:304692
// Expected:
//   - Sale Bill list opens
// spec-hash: 2c0d8e1ebb0a4da5
import { test, expect } from '../../lib/fixtures';

test('Alt+M opens the Sale Bill list → in QA Pharma Distribution → open Dashboard → Sale Bill list opens', { tag: ['@TC_CSAL_030', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_030', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Pharma Distribution');
  await app.openScreen('dashboard');
  // Shortcut Alt+M on the dashboard
  await app.press('Alt+M');
  // Sale Bill list opens
  await app.waitText('GST Invoice List');
  // Bill list grid
  await app.assertVisible('xpath=//div[@col-id="entryNo"]');
  await app.screenshot('TC_CSAL_030');
});
