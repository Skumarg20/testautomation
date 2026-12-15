// TC_CMAS_059: Create Item shows Advanced Info tabs Quantity, Other Info, Rate and Discount
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, ui, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Master > Inventory Master > Item -> Create -> tick Advanced Info
//   - KB: crawl Item/CREATE tabs; careportal:309503 (Discount, Quantity, Other Info sections)
// Expected:
//   - Tabs Quantity, Other Info, Rate and Discount are shown
// Destructive: yes
// spec-hash: 9ab59e5a4c828ec3
import { test, expect } from '../../lib/fixtures';

test('Create Item shows Advanced Info tabs Quantity, Other Info, Rate and Discount → in QA GST Billing General → Tabs Quantity, Other Info, Rate and Discount are shown', { tag: ['@TC_CMAS_059', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_059', createsData: false });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Advance Info: tick its checkbox (11-Dec-2026: "Advance Info" is the caption of checkbox #moreInfo, not a <label>;
  // until it is ticked the tabs are covered by the panel and cannot be clicked - seen live in QA Chemist)
  await app.click('#moreInfo');
  await app.sleep(2);
  // Section Quantity
  await app.assertVisible('xpath=//*[self::a or self::button or self::li or self::span][normalize-space()="Quantity"]');
  // Section Other Info
  await app.assertVisible('xpath=//*[self::a or self::button or self::li or self::span][normalize-space()="Other Info"]');
  // Section Rate
  await app.assertVisible('xpath=//*[self::a or self::button or self::li or self::span][normalize-space()="Rate"]');
  // Section Discount
  await app.assertVisible('xpath=//*[self::a or self::button or self::li or self::span][normalize-space()="Discount"]');
  await app.click('xpath=//a[normalize-space()="Discount"]', { optional: true });
  await app.sleep(1);
  await app.assertText('Maximum Discount', { optional: true });
  await app.click('xpath=//a[normalize-space()="Quantity"]', { optional: true });
  await app.sleep(1);
  await app.assertText('Minimum');
  await app.screenshot('TC_CMAS_059');
  await app.cleanup(async () => {
    // Press Esc (the key, as the case says) to close the form without saving
    await app.press('Escape', { note: 'Esc' });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  // Reviewer remark (14-Dec-2026): after Esc the system goes to the Dashboard (nothing saved)
  await app.waitText('Net Sale', { note: 'Dashboard after Esc' });
  expect(app.page.url(), 'the Dashboard after Esc').toContain('/dashboard');
});
