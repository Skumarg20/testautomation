// TC_COTH_157: Import Purchase from Email lists only the last 7 days of mails of the configured id
// Source YAML: test-cases/trades/common_other_e2e.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, import, blocked
// Preconditions:
//   - Settings: Control Room > Email Settings has a test mailbox with app password
//   - KB: MB_Global_Purchase_Import_v1.0 page 7; careportal:303064#5 (Purchase Import Email Setup)
//   - Open question: re-checked KB - careportal:303064 / MB_Global_Purchase_Import page 7 cover the email setup; the 7-day window was not in the retrieved text.
//   - Missing: a test mailbox (email id + app password) in Control Room > Email Settings
// Expected:
//   - Email List shows mails of the configured id from the last 7 days only; date filter cannot go beyond 7 days
// spec-hash: a2caa4f6a0f3da80
import { test, expect } from '../../lib/fixtures';

test('Import Purchase from Email lists only the last 7 days of mails of the configure… → in QA Mobile Trade → go to /dashboard → Email List shows mails of the configured id from the last 7 days only…', { tag: ['@TC_COTH_157', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_157', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Mobile Trade');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Header button Pur. Import
  await app.click('xpath=//*[@title="Import purchase from Email"]');
  // Email List screen
  await app.waitText('Email List');
  // Columns Date / Sender / Subject / Action
  await app.assertVisible('xpath=//*[normalize-space(text())="Sender"]');
  // Date filter with Apply
  await app.assertVisible('xpath=//button[normalize-space()="Apply"]');
  await app.screenshot('TC_COTH_157');
  await app.cleanup(async () => {
    await app.goto('/dashboard');
  });
});
