// TC_CMAS_216: A setting changed in company A is not changed in company B
// Source YAML: test-cases/trades/common_masters_admin.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: company   Priority: p1   Category: CORE
// Tags: trade:all, settings, tenancy, hand-written, not-run-yet
// Preconditions:
//   - Data: two companies on the login (CHEMIST AUTOMATION (AGENT) and another, read-only)
//   - Manual steps: in A change 'Show Internet Speed' and save; switch to B and open Control Room; restore A
//   - KB: config-system/README.md#3 (ProfileCompanyWise row per company)
//   - Companies: A = QA GST Chemist (changed, put back by the library), B = QA GST Grocery (read only)
//   - The library puts settings back on the CURRENT company, so the test returns to A in a clean-up block
// Expected:
//   - B keeps its own value
// Sources: backend/knowledge/control_room.yaml (Show Internet Speed, qa all Yes); config-system/README.md#3 (ProfileCompanyWise row per company); app.ts useCompany / undoSettings
import { test, expect } from '../../lib/fixtures';

test('Setting is per company → QA GST Chemist: Show Internet Speed = No → switch to QA GST Grocery → its Show Internet Speed is still Yes → back to QA GST Chemist (setting put back)', { tag: ['@TC_CMAS_216', '@p1', '@company'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_216', createsData: true });
  await app.useCompany('QA GST Chemist');
  // Company A: change Show Internet Speed (Yes -> No); the library puts it back after the test
  await app.ensureSetting('Show Internet Speed = No');
  await app.assertSetting('Show Internet Speed = No');
  // Company B
  await app.useCompany('QA GST Grocery', { noBaseline: true });
  // B keeps its own value
  await app.assertSetting('Show Internet Speed = Yes');
  await app.screenshot('TC_CMAS_216');
  await app.cleanup(async () => {
    // Back to A so the library puts A's setting back in A
    await app.useCompany('QA GST Chemist', { noBaseline: true });
  });
});
