// TC_COTH_144: Alt+P opens a new Purchase Bill from the dashboard
// Source: Downloads/Ten Points Test Cases (2).xlsx, sheet "11-12-2026" (reviewed; Validated Manual Test Steps applied). Verdict: Review - usable
// Old source YAML: test-cases/trades/common_other_e2e.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, keyboard, shortcut, passed
// Preconditions:
//   - KB: careportal:304692
// Expected:
//   - Purchase Bill create screen opens
// spec-hash: 99e576e02e8b8221
import { test, expect } from '../../lib/fixtures';

test('Alt+P opens a new Purchase Bill from the dashboard → QA Computer Hardware → Alt+H, confirm leave → dashboard → Alt+P → new Purchase Bill with its supplier list (Select Party) → tab "Purchase Bill 1" → header Invoice No. → Purchase Bill create screen opens', { tag: ['@TC_COTH_144', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_144', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA Computer Hardware');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Dashboard
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Shortcut Alt+P
  await app.press('Alt+p');
  // New Purchase Bill opens with its supplier list
  await app.waitText('Select Party');
  // Tab 'Purchase Bill 1' (create screen)
  await app.assertVisible('xpath=//*[contains(normalize-space(text()),"Purchase Bill 1")]');
  // Purchase bill header (Invoice No.)
  await app.assertVisible('xpath=//*[normalize-space()="Invoice No."]');
  await app.screenshot('TC_COTH_144');
  await app.cleanup(async () => {
    // Esc: leave the bill (or close a popup/panel)
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of a new empty bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Second bill tab, if any
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    // On the dashboard
    await app.waitText('Net Sale');
  });
});
