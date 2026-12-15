// TC_AUTH_001: Signing in with valid credentials should reach the dashboard
// Source YAML: test-cases/01_auth.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: auth   Priority: p1
// Tags: smoke
// Preconditions:
//   - The demo account is active
//   - Sign-in details are filled in under Settings
// Expected:
//   - The dashboard loads
//   - The company name appears in the header
// spec-hash: 5c06fffb77115014
import { test, expect } from '../../lib/fixtures';

test('Signing in with valid credentials should reach the dashboard → open Dashboard → The dashboard loads', { tag: ['@TC_AUTH_001', '@p1', '@auth'] }, async ({ app }) => {
  app.meta({ id: 'TC_AUTH_001', createsData: false });
  // Menu se dashboard kholo (URL se nahi)
  await app.openScreen('dashboard');
  await app.assertText('Dashboard');
});
