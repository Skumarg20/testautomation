// TC_014: QA5 record - Utilities shows Data Backup
// Source YAML: test-cases/saved/TC_014.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: studio, priority-medium
// Preconditions:
//   - Created by QA Tester 5 | 2026-11-23 19:12
// Expected:
//   - QA release test of Record paste flow (qa5). Safe to delete.
// spec-hash: 26657fa68fc59fbf
import { test, expect } from '../../lib/fixtures';

test('QA5 record - Utilities shows Data Backup → open Dashboard → open Utilities → QA release test of Record paste flow (qa5). Safe to delete.', { tag: ['@TC_014', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_014', createsData: false });
  // await page.goto('https://books6.margbooks.com/');
  await app.openScreen('dashboard');
  // Log in
  await app.note('Log in (the runner signs in before every test)');
  // await page.goto('https://books6.margbooks.com/mb/utillity-menu');
  await app.openScreen('utilities');
  // await expect(page.getByText('Data Backup')).toBeVisible();
  await app.assertText('Data Backup');
});
