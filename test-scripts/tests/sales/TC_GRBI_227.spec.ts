// TC_GRBI_227: Ask Party in Retail Billing = Ask opens the party ledger window when a sale bill is created
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, retail-billing, settings, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Settings: Control Room > Ask Party in Retail Billing = Ask
//   - Manual steps: Settings > Control Room > Configure -> search 'Ask Party' -> Ask -> Esc -> Yes -> OK; Sale > Bill (+)
//   - KB: careportal:296574 (select 'Ask' so the Party ledger window displays when creating the Sale Bill), registry 2370
// Expected:
//   - The party ledger window opens after the bill date
// Destructive: yes
// spec-hash: e8a48388e981439a
import { test, expect } from '../../lib/fixtures';

test('Ask Party in Retail Billing = Ask opens the party ledger window when a sale bil… → in QA Grocery → The party ledger window opens after the bill date', { tag: ['@TC_GRBI_227', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_227', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['Ask Party in Retail Billing = Ask'] });
  // Precondition: Ask Party in Retail Billing = Ask
  await app.ensureSetting('Ask Party in Retail Billing = Ask', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(5);
  // Sale Bill Setting (gear on the bill)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Basic Setting', { insideModal: true });
  // Ask Party in Retail Billing = Ask
  await app.select('#txtaskpartyinretailbilling', 'Ask');
  await app.sleep(2);
  await app.assertValue('#txtaskpartyinretailbilling', 'Ask');
  await app.press('Escape');
  await app.sleep(3);
  // Esc Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(2);
  // Exit without saving: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Bill Date
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Enter on the bill date
  await app.press('Enter');
  // Party ledger window opens after the date
  await app.waitText('Select Party');
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space(text())="Select Party"]');
  await app.screenshot('TC_GRBI_227');
  // Close the party list
  await app.press('Escape');
  await app.sleep(2);
  await app.cleanup(async () => {
    // Sale Bill Setting (gear on the bill)
    await app.click('#aControlRoomSetting');
    await app.waitText('Sale Bill Setting');
    await app.sleep(1);
    await app.clickText('Basic Setting', { insideModal: true });
    // Ask Party in Retail Billing = Don't Ask
    await app.select('#txtaskpartyinretailbilling', 'Don\'t Ask');
    await app.sleep(2);
    await app.assertValue('#txtaskpartyinretailbilling', 'Don\'t Ask');
    await app.press('Escape');
    await app.sleep(3);
    // Close any popup
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close an open bill
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.sleep(2);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1);
  });
});
