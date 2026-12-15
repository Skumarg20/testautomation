// TC_031: QA5 record r5 - Utilities shows Data Backup
// Source YAML: test-cases/saved/TC_031.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: studio, priority-medium
// Preconditions:
//   - Created by QA Tester 5 | 2026-11-23 23:15
// Expected:
//   - QA release retest r5 of Record paste flow (qa5). Safe to delete.
// spec-hash: 3222028fd796b8f8
import { test, expect } from '../../lib/fixtures';

test('QA5 record r5 - Utilities shows Data Backup → open Dashboard → open Utilities → QA release retest r5 of Record paste flow (qa5). Safe to delete.', { tag: ['@TC_031', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_031', createsData: false });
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
