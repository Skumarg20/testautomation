// TC_PUR_059: Roles: who may create/modify/delete a debit note
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, unverified, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase-return-debit-note.md DNV-16 (scenarios/auth.md)
//   - Group: J14b Debit note voucher (Accounting Transactions > Debit Note)
// Expected:
//   - UNVERIFIED (no role matrix, auth.md Q3)
// spec-hash: e60deee089932dfb
import { test, expect } from '../../lib/fixtures';

test('Roles: who may create/modify/delete a debit note → in QA Automobile → UNVERIFIED (no role matrix, auth.md Q3)', { tag: ['@TC_PUR_059', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_059', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Automobile');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Return (as the admin user)
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]');
  await app.sleep(4);
  // Purchase Return screen opens for the admin user
  await app.assertText('Return');
  await app.screenshot('TC_PUR_ROLE_return');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Accounting Trans.
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  // Debit Note list (admin)
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Debit Note"]');
  await app.waitText('Debit Note Voucher List');
  // Create is offered to the admin user
  await app.assertVisible('role=button:Create/F2');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
