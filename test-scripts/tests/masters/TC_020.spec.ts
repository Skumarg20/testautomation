// TC_020: QA5 record r2 - Utilities shows Data Backup
// Source YAML: test-cases/saved/TC_020.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: studio, priority-medium
// Preconditions:
//   - Created by QA Tester 5 | 2026-11-23 20:22
// Expected:
//   - QA release retest r2 of Record paste flow (qa5). Safe to delete.
// spec-hash: cb5ed42a2b589c7f
import { test, expect } from '../../lib/fixtures';

test('QA5 record r2 - Utilities shows Data Backup → open Dashboard → open Utilities → QA release retest r2 of Record paste flow (qa5). Safe to delete.', { tag: ['@TC_020', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_020', createsData: false });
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
