// TC_AUTH_002: An unregistered email should not get past the sign-in page
// Source YAML: test-cases/01_auth.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: auth   Priority: p1
// Tags: breaks_session, negative, smoke
// Preconditions:
//   - This uses an address on the .invalid domain, so no account can exist for it. Nothing needs to be set up.
//   - This test signs out. The runner puts it near the end so it does not cut short the tests that follow.
// Expected:
//   - It stops on the Sign In page
//   - It never reaches the password screen
// spec-hash: f9569683e3e76954
import { test, expect } from '../../lib/fixtures';

test('An unregistered email should not get past the sign-in page → It stops on the Sign In page', { tag: ['@TC_AUTH_002', '@p1', '@auth'] }, async ({ app }) => {
  app.meta({ id: 'TC_AUTH_002', createsData: false });
  // Profile icon
  await app.click('nav.profile');
  // Logout
  await app.click('nav.logout');
  await app.waitText('Sign In', { timeoutMs: 20000 });
  await app.fill('login.username', '{{unregistered_user}}');
  await app.click('login.submit');
  await app.sleep(3);
  // Andar nahi ghusna chahiye
  await app.assertNoText('Books From');
  // Sign In page pe hi rehna chahiye
  await app.assertText('Sign In');
});
