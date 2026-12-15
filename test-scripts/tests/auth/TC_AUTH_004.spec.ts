// TC_AUTH_004: A real user with the wrong password should not get in
// Source YAML: test-cases/01_auth.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: auth   Priority: p1
// Tags: smoke, negative, breaks_session
// Preconditions:
//   - This uses the real user from Settings, who is registered, but with a deliberately wrong password.
//   - This test signs out. The runner puts it near the end.
// Expected:
//   - The password screen appears, since the user is registered
//   - The wrong password does not let them in
// spec-hash: ff487d8f7f8e98f4
import { test, expect } from '../../lib/fixtures';

test('A real user with the wrong password should not get in → The password screen appears, since the user is registered', { tag: ['@TC_AUTH_004', '@p1', '@auth'] }, async ({ app }) => {
  app.meta({ id: 'TC_AUTH_004', createsData: false });
  // Profile icon
  await app.click('nav.profile');
  // Logout
  await app.click('nav.logout');
  await app.waitText('Sign In', { timeoutMs: 20000 });
  await app.fill('login.username', '{{config_user}}');
  await app.click('login.submit');
  // User register hai, isliye password screen aani chahiye
  await app.assertVisible('login.password');
  await app.fill('login.password', 'definitely-wrong-pw-9x7z');
  await app.click('login.continue');
  await app.sleep(3);
  // Galat password se andar nahi ghusna chahiye
  await app.assertNoText('Books From');
});
