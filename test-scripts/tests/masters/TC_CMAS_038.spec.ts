// TC_CMAS_038: Open Master > Accounts Master > Sale and the Sale Master create form
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, positive, ui, app_defect
// Preconditions:
//   - Manual steps: Master > Accounts Master > Sale -> Create (F2)
//   - KB: system-kb/modules/master.md#accountmaster-4-part-4; crawl Master/Accounts Master/Sale/CREATE
// Expected:
//   - Heading 'Sale Master'; fields Sales Type, Type, Local, Central, nature Sales / Branch Transfer / Export / Deemed Export / Sales to SEZ / Reverse Charge; buttons F10, F9 Clear, Esc Close
// Known issue: yes
// spec-hash: e541261c1b1aec63
import { test, expect } from '../../lib/fixtures';

test('Open Master > Accounts Master > Sale and the Sale Master create form → in QA GST Automobile → go to /mstr/sale-type → Heading \'Sale Master\'; fields Sales Type, Type, Local, Central, natur…', { tag: ['@TC_CMAS_038', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_038', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Automobile');
  // Master > Accounts Master > Sale
  await app.goto('/mstr/sale-type');
  // Sale Master list
  await app.waitText('Sale Master');
  // Create (F2)
  await app.press('F2');
  await app.waitText('Create Sale Master');
  await app.assertText('Sales Type');
  await app.assertText('Local');
  await app.assertText('Central');
  await app.assertText('Nature of Transaction');
  await app.assertText('Sales');
  await app.assertText('Taxability');
  await app.assertText('Tax Ledger');
  await app.assertText('Clear');
  await app.assertText('Close');
  await app.screenshot('TC_CMAS_038');
  // KB: nature Branch Transfer
  await app.assertVisible('xpath=//*[normalize-space(text())=\'Branch Transfer\']');
  // KB: nature Export
  await app.assertVisible('xpath=//*[normalize-space(text())=\'Export\']');
  // KB: nature Deemed Export
  await app.assertVisible('xpath=//*[normalize-space(text())=\'Deemed Export\']');
  // KB: nature Sales to SEZ
  await app.assertVisible('xpath=//*[normalize-space(text())=\'Sales to SEZ\']');
  // KB: nature Reverse Charge
  await app.assertVisible('xpath=//*[normalize-space(text())=\'Reverse Charge\']');
});
