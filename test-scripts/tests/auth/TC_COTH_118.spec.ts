// TC_COTH_118: After PIN login, Purchase bill opens and saves like after password login
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: auth   Priority: p1   Category: CORE
// Tags: trade:all, auth, purchase, hand-written, not-run-yet
// Preconditions:
//   - Data: PIN login of a test user
//   - Manual steps: PIN login -> Purchase > Bill -> Create
//   - KB: jira MBC-12828 (purchase bill blank and error after PIN login)
// Expected:
//   - Purchase bill screen is filled normally and a test purchase can be saved without error
// Sources: jira MBC-12828
// FIXME: Needs a PIN login of a dedicated test user (second login); the library signs in only with the configured password login
import { test, expect } from '../../lib/fixtures';

test('Purchase bill after PIN login → PIN login → Purchase > Bill → Create → screen filled normally → test purchase saves', { tag: ['@TC_COTH_118', '@p1', '@auth'] }, async ({ app }) => {
  test.fixme(true, 'Needs a PIN login of a dedicated test user (second login); the library signs in only with the configured password login');
  app.meta({ id: 'TC_COTH_118', createsData: true });
  await app.useCompany('QA GST Billing General');
});
