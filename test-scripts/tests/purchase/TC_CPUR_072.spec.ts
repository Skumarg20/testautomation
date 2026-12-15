// TC_CPUR_072: Alt+P opens the purchase entry window from anywhere
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:all, keyboard, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Manual steps: from Dashboard press Alt+P
//   - KB: e2e_scripts/scenarios/purchase.md (entry window opened by Create/F2 or Alt+P, live-checked)
// Expected:
//   - Purchase Bill entry window (/transaction) opens
// Destructive: yes
// spec-hash: f749ac85bccf8cf7
import { test, expect } from '../../lib/fixtures';

test('Alt+P opens the purchase entry window from anywhere → in QA GST Billing General → open Sale List → Purchase Bill entry window (/transaction) opens', { tag: ['@TC_CPUR_072', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_072', createsData: false });
  await app.useCompany('QA GST Billing General');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Alt+P from the dashboard
  await app.press('Alt+p');
  await app.sleep(2);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // New Purchase Bill with Select Party
  await app.waitText('Select Party', { note: 'New Purchase Bill with Select Party' });
  await app.screenshot('TC_CPUR_072_dash');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
  // Sale > Bill list
  await app.openScreen('sale_list');
  await app.waitText('Sale Bill List');
  await app.sleep(2);
  // Alt+P from the sale bill list
  await app.press('Alt+p');
  await app.sleep(2);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Purchase Bill opens again
  await app.waitText('Select Party');
  await app.screenshot('TC_CPUR_072_sale');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
