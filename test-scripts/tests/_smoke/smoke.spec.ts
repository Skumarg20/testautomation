// Smoke test of the shared library (test-scripts/lib): sign in, QA company, a read-only screen, one harmless Control Room
// setting that the fixture puts back after the test (look for "SETTING BACK" in the step log).
// Only QA test companies. Run it alone:  npx playwright test tests/_smoke
import { test, expect } from '../../lib/fixtures';

test('Library Smoke → Sign In → Open QA GST Chemist → Open Item List → Item List Shows → Set Show Printer List = Yes → Put Back After The Test', { tag: ['@smoke'] }, async ({ app }) => {
  app.meta({ id: 'SMOKE_LIB', createsData: false });
  await app.useCompany('QA GST Chemist');
  await app.openScreen('item');
  await app.waitText('Item List');
  await app.assertVisible('a#aControlRoomSetting');
  await app.ensureSetting('Show Printer List = Yes');
  await app.assertSetting('Show Printer List = Yes');
  expect(app.vars._company).toBe('QA GST Chemist');
});
