// TC_GST_009: E-Invoice configuration password field masks the value
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, security, trade:all, app_defect
// Preconditions:
//   - Source: ai-projects e2e/scenarios/e-invoice.md EI-09
// Expected:
//   - The E-Invoice configuration Password field masks the value (input type=password)
// Known issue: yes
// spec-hash: 276d6734f3d8d7b2
import { test, expect } from '../../lib/fixtures';

test('E-Invoice configuration password field masks the value → in QA GST Computer Hardware → The E-Invoice configuration Password field masks the value (input typ…', { tag: ['@TC_GST_009', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_009', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Computer Hardware');
  await app.press('Alt+h');
  await app.sleep(3);
  // Settings (Dashboard Setting)
  await app.click('#aControlRoomSetting');
  await app.waitText('Dashboard Setting');
  // Control Room > Configure
  await app.click('xpath=//*[normalize-space(text())="Control Room"]/following::button[normalize-space()="Configure"][1]', { insideModal: true });
  await app.waitText('All Options');
  await app.sleep(3);
  // E-Invoice GSP User ID field
  await app.assertVisible('#txt4118');
  await app.screenshot('TC_GST_009');
  // E-Invoice Password field must mask the value (type=password)
  await app.assertVisible('xpath=//input[@id="txt4119"][@type="password"]');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(2);
    await app.press('Alt+h');
  });
});
