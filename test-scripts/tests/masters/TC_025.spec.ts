// TC_025: QA5 record r3 - Utilities shows Data Backup
// Source YAML: test-cases/saved/TC_025.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: studio, priority-medium
// Preconditions:
//   - Created by QA Tester 5 | 2026-11-23 21:44
// Expected:
//   - QA release retest r3 of Record paste flow (qa5). Safe to delete.
// spec-hash: 5db52f12b7022f20
import { test, expect } from '../../lib/fixtures';

test('QA5 record r3 - Utilities shows Data Backup → open Dashboard → open Utilities → QA release retest r3 of Record paste flow (qa5). Safe to delete.', { tag: ['@TC_025', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_025', createsData: false });
  // await page.goto('https://books6.margbooks.com/');
  await app.openScreen('dashboard');
  // await login(page);
  await app.note('Log in (the runner signs in before every test)');
  // await page.waitForTimeout(2000);
  await app.sleep(2);
  // await page.goto('https://books6.margbooks.com/mb/utillity-menu');
  await app.openScreen('utilities');
  // await expect(page.getByText('Data Backup')).toBeVisible();
  await app.assertText('Data Backup');
});
