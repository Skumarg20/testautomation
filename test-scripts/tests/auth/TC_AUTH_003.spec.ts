// TC_AUTH_003: Submitting the sign-in form empty should be refused
// Source YAML: test-cases/01_auth.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: auth   Priority: p2
// Tags: breaks_session, negative
// Preconditions:
//   - This test signs out through profile > Logout. The runner puts it near the end for that reason.
// Expected:
//   - An empty form does not go through
//   - It stays on the Sign In page
// spec-hash: de20c4f7dcbfc036
import { test, expect } from '../../lib/fixtures';

test('Submitting the sign-in form empty should be refused → An empty form does not go through', { tag: ['@TC_AUTH_003', '@p2', '@auth'] }, async ({ app }) => {
  app.meta({ id: 'TC_AUTH_003', createsData: false });
  await app.click('nav.profile');
  await app.click('nav.logout');
  await app.waitText('Sign In', { timeoutMs: 20000 });
  // Khali form submit
  await app.click('login.submit');
  await app.sleep(2);
  // Sign In page pe hi rehna chahiye
  await app.assertText('Sign In');
  await app.assertNoText('Books From');
});
