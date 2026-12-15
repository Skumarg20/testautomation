// TC_CACC_139: Picking a voucher date does not jump to a date of last month
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: trade:all, accounting, date, regression, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Payment -> open the date picker -> choose today
//   - KB: support:cluster:accounts:voucher:7 (date auto picked a date of last month)
// Expected:
//   - The chosen date stays in the field
// Destructive: yes
// spec-hash: 153882c358909aaf
import { test, expect } from '../../lib/fixtures';

test('Picking a voucher date does not jump to a date of last month → in QA Billing General → The chosen date stays in the field', { tag: ['@TC_CACC_139', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_139', createsData: false });
  await app.useCompany('QA Billing General');
  // Item list (a screen with the side menu)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Mouse over the side menu (it expands)
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Side menu Accounting Trans.
  await app.click('xpath=//span[normalize-space(text())="Accounting Trans."]');
  await app.sleep(1);
  // Accounting Trans. > Payment
  await app.click('xpath=//a[@title="Payment"]', { optional: true });
  await app.sleep(2);
  await app.hover('#lft-dropdown', { optional: true });
  // Group was closed: click it again
  await app.click('xpath=//span[normalize-space(text())="Accounting Trans."]', { optional: true });
  await app.sleep(1);
  // Link (if not opened yet)
  await app.click('xpath=//a[@title="Payment"]', { optional: true });
  await app.waitText('Payment Voucher List');
  await app.sleep(2);
  // Create/F2: new Payment
  await app.press('F2');
  await app.waitText('Payment Voucher');
  await app.sleep(2);
  // Date box
  await app.click('xpath=//*[@formcontrolname="entryDate"]//input | //input[@formcontrolname="entryDate"] | //input[contains(@class,"mydate")]', { optional: true });
  // Calendar icon
  await app.click('xpath=(//*[contains(@class,"btnpicker") or contains(@class,"calendar-icon") or contains(@class,"mydp")])[1]', { optional: true });
  await app.sleep(1);
  // Pick today
  await app.click('xpath=(//*[contains(@class,"markcurrday") or contains(@class,"currday")])[1]', { optional: true, note: 'Pick today' });
  await app.sleep(1);
  await app.press('Tab');
  await app.sleep(1);
  // Date stays today, not last month
  await app.assertText('{today}');
  await app.press('Escape');
  await app.sleep(1.5);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Item list (a screen with the side menu)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Mouse over the side menu (it expands)
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Side menu Accounting Trans.
  await app.click('xpath=//span[normalize-space(text())="Accounting Trans."]');
  await app.sleep(1);
  // Accounting Trans. > Receipt
  await app.click('xpath=//a[@title="Receipt"]', { optional: true });
  await app.sleep(2);
  await app.hover('#lft-dropdown', { optional: true });
  // Group was closed: click it again
  await app.click('xpath=//span[normalize-space(text())="Accounting Trans."]', { optional: true });
  await app.sleep(1);
  // Link (if not opened yet)
  await app.click('xpath=//a[@title="Receipt"]', { optional: true });
  await app.waitText('Receipt Voucher List');
  await app.sleep(2);
  // Create/F2: new Receipt
  await app.press('F2');
  await app.waitText('Receipt Voucher');
  await app.sleep(2);
  // Date box
  await app.click('xpath=//*[@formcontrolname="entryDate"]//input | //input[@formcontrolname="entryDate"] | //input[contains(@class,"mydate")]', { optional: true });
  // Calendar icon
  await app.click('xpath=(//*[contains(@class,"btnpicker") or contains(@class,"calendar-icon") or contains(@class,"mydp")])[1]', { optional: true });
  await app.sleep(1);
  // Pick today
  await app.click('xpath=(//*[contains(@class,"markcurrday") or contains(@class,"currday")])[1]', { optional: true, note: 'Pick today' });
  await app.sleep(1);
  await app.press('Tab');
  await app.sleep(1);
  // Date stays today, not last month
  await app.assertText('{today}');
  await app.press('Escape');
  await app.sleep(1.5);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Item list (a screen with the side menu)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Mouse over the side menu (it expands)
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Side menu Accounting Trans.
  await app.click('xpath=//span[normalize-space(text())="Accounting Trans."]');
  await app.sleep(1);
  // Accounting Trans. > Journal
  await app.click('xpath=//a[@title="Journal"]', { optional: true });
  await app.sleep(2);
  await app.hover('#lft-dropdown', { optional: true });
  // Group was closed: click it again
  await app.click('xpath=//span[normalize-space(text())="Accounting Trans."]', { optional: true });
  await app.sleep(1);
  // Link (if not opened yet)
  await app.click('xpath=//a[@title="Journal"]', { optional: true });
  await app.waitText('Journal Voucher List');
  await app.sleep(2);
  // Create/F2: new Journal
  await app.press('F2');
  await app.waitText('Journal Voucher');
  await app.sleep(2);
  // Date box
  await app.click('xpath=//*[@formcontrolname="entryDate"]//input | //input[@formcontrolname="entryDate"] | //input[contains(@class,"mydate")]', { optional: true });
  // Calendar icon
  await app.click('xpath=(//*[contains(@class,"btnpicker") or contains(@class,"calendar-icon") or contains(@class,"mydp")])[1]', { optional: true });
  await app.sleep(1);
  // Pick today
  await app.click('xpath=(//*[contains(@class,"markcurrday") or contains(@class,"currday")])[1]', { optional: true, note: 'Pick today' });
  await app.sleep(1);
  await app.press('Tab');
  await app.sleep(1);
  // Date stays today, not last month
  await app.assertText('{today}');
  await app.press('Escape');
  await app.sleep(1.5);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  await app.screenshot('TC_CACC_139');
});
