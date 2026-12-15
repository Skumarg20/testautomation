// TC_GRBI_235: Home Delivery checkbox and time fields show on the sale bill only when Home Delivery = Yes
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:grocery, trade:billing, home-delivery, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Home Delivery (CR 4131) = No, then Yes
//   - Manual steps: Sale > Bill (+) -> look below the item grid for 'Home Delivery' and 'Time :'
//   - KB: 13-configuration-and-number-series.md 2.5 T1 (checkbox isHomeDelivery shown when CR 4131 'Home Delivery' == T, processout.transaction.component.html:767-772), onedrive:MARG BOOKS (2)/HOME DELIVERY/Home_Delivery_v1.1.docx#2 (Fig 1.2 Home Delivery option in Sale bill creation)
// Expected:
//   - With 4131 = No there is no Home Delivery checkbox on the sale bill
//   - With 4131 = Yes the 'Home Delivery' checkbox with a 'Time :' from/to pair is shown
// Destructive: yes
// spec-hash: a22d201af208112a
import { test, expect } from '../../lib/fixtures';

test('Home Delivery checkbox and time fields show on the sale bill only when Home Del… → in QA Grocery → set Home Delivery = No → With 4131 = No there is no Home Delivery checkbox on the sale bill', { tag: ['@TC_GRBI_235', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_235', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['Home Delivery = No'] });
  // Precondition: Home Delivery = No
  await app.ensureSetting('Home Delivery = No', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.setSetting('Home Delivery = No');
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // No Home Delivery checkbox
  await app.assertNoText('Home Delivery');
  // No Time fields
  await app.assertNoText('Time :');
  await app.screenshot('TC_GRBI_235_no');
  // Close
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.setSetting('Home Delivery = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Checkbox shown
  await app.assertText('Home Delivery');
  // Time From/To shown
  await app.assertText('Time');
  await app.screenshot('TC_GRBI_235_yes');
  // Close
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    // Put back
    await app.setSetting('Home Delivery = No');
  });
});
