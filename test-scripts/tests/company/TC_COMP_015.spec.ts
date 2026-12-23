// TC_COMP_015: Usage figures (users, GSTIN, e-invoice, SMS ...) are shown as used / total. UNVERIFIED format.
// Source YAML: test-cases/library/company.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: company   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/subscription-status.md SS-07
// Expected:
//   - Add-ons Stats show each add-on (Users, Invoice, Organisation, GSTIN, WhatsApp...) as two figures a/b under a donut; the second figure is the used count (Users 29/2 with 2 users)
// spec-hash: e2624261c85aef0e
import { test, expect } from '../../lib/fixtures';

test('Usage figures (users, GSTIN, e-invoice, SMS ...) are shown as used / total. UNV… → in QA GST Computer Hardware → Add-ons Stats show each add-on (Users, Invoice, Organisation, GSTIN…', { tag: ['@TC_COMP_015', '@p2', '@company'] }, async ({ app }) => {
  app.meta({ id: 'TC_COMP_015', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Computer Hardware');
  await app.press('Alt+h');
  await app.sleep(3);
  // Settings (Dashboard Setting)
  await app.click('#aControlRoomSetting');
  await app.waitText('Dashboard Setting');
  // Manage subscription and plan > Configure
  await app.click('xpath=//*[normalize-space(text())="Manage subscription and plan"]/following::button[normalize-space()="Configure"][1]', { insideModal: true });
  await app.waitText('Add-ons Stats');
  await app.sleep(3);
  // Add-ons Stats: Users shows two figures 'a/b'
  await app.assertVisible('xpath=//*[normalize-space()="Users"]/following::*[contains(normalize-space(text()),"/")][1]');
  // Add-ons Stats: Invoice shows two figures 'a/b'
  await app.assertVisible('xpath=//*[normalize-space()="Invoice"]/following::*[contains(normalize-space(text()),"/")][1]');
  // Add-ons Stats: Organisation shows two figures 'a/b'
  await app.assertVisible('xpath=//*[normalize-space()="Organisation"]/following::*[contains(normalize-space(text()),"/")][1]');
  // Add-ons Stats: GSTIN shows two figures 'a/b'
  await app.assertVisible('xpath=//*[normalize-space()="GSTIN"]/following::*[contains(normalize-space(text()),"/")][1]');
  await app.screenshot('TC_COMP_015');
  await app.press('Alt+h');
  await app.sleep(2);
});
