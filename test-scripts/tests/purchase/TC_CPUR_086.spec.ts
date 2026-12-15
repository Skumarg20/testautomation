// TC_CPUR_086: Email button on the purchase list opens the mail form (do not send)
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:all, list, ui, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Purchase > Bill -> tick a bill -> Email -> close the form without sending
//   - KB: careportal:302920#4
// Expected:
//   - Email form opens with the bill attached; nothing is sent when it is closed
// Destructive: yes
// spec-hash: 5226433e4d1f9884
import { test, expect } from '../../lib/fixtures';

test('Email button on the purchase list opens the mail form (do not send) → in QA Billing General → open Purchase List → Email form opens with the bill attached; nothing is sent when it is c…', { tag: ['@TC_CPUR_086', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_086', createsData: false });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Purchase Bill List
  await app.openScreen('purchase_list');
  await app.sleep(4);
  // Tick the first bill
  await app.click('xpath=(//div[@role="row"][@row-index="0"]//input[@type="checkbox"] | //div[@role="row"][@row-index="0"]//*[contains(@class,"ag-selection-checkbox")])[1]');
  await app.sleep(1.5);
  // Email button
  await app.clickText('Email');
  await app.sleep(3);
  // Email form opens
  await app.waitText('Subject');
  await app.assertText('To');
  await app.screenshot('TC_CPUR_086');
  await app.cleanup(async () => {
    // Close without sending
    await app.press('Escape');
    await app.sleep(2);
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close") or normalize-space()="×"]', { optional: true, insideModal: true });
    await app.sleep(1.5);
  });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
});
