// TC_012: login
// Source YAML: test-cases/saved/TC_012.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: auth   Priority: p3
// Tags: studio, priority-low
// Preconditions:
//   - Created by QA Tester 4 | 2026-11-24 09:45
// spec-hash: 1d4b72bcf275b55d
import { test, expect } from '../../lib/fixtures';

test('login → open Dashboard', { tag: ['@TC_012', '@p3', '@auth'] }, async ({ app }) => {
  app.meta({ id: 'TC_012', createsData: false });
  // await page.goto('https://books6.margbooks.com/');
  await app.openScreen('dashboard');
  // await login(page);
  await app.note('Log in (the runner signs in before every test)');
});
