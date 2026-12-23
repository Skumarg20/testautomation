// TC_CMAS_228: Menu hidden by role is still reachable by URL (rights are not enforced by the API)
// Source YAML: test-cases/trades/common_masters_admin.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: users   Priority: p1   Category: CORE
// Tags: trade:all, permission, security, unverified
// Preconditions:
//   - Data: second login with a role lacking Ledger Master
//   - Manual steps: open /mstr ledger list URL directly
//   - KB: role-management-flow.md#1 ('The API does not enforce these rights; hiding a menu is the whole enforcement'); menu-master/route-mapping.md#guards-and-rights; jira:MBC-2881, jira:MBC-361 (re-checked)
//   - Open question for PO: re-checked KB - jira only adds role rights for menus; no doc says direct URL access must be refused (KB code says the API does not enforce rights).
// Expected:
//   - Expected: refused; KB predicts the page and data load - security finding for the product owner
// Sources:
//   - role-management-flow.md#1 ('The API does not enforce these rights'); menu-master/route-mapping.md#guards-and-rights
//   - backend/knowledge/accounts.yaml (Ledger Master List /partymaster/list)
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Menu hidden by role is still reachable by URL → sign in as a user whose role lacks Ledger Master → open /partymaster/list directly → expected: refused (KB predicts the page and data load: security finding)', { tag: ['@TC_CMAS_228', '@p1', '@users'] }, async ({ app }) => {
  test.fixme(true, 'Needs a second login whose role lacks Ledger Master; the test library signs in once per worker with the shared QA login and has no second user, and the expected result is an open question for the PO.');
  app.meta({ id: 'TC_CMAS_228', createsData: false });
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.goto('/partymaster/list');
  await app.assertNoText('Ledger Master');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
