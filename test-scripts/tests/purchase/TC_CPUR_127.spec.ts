// TC_CPUR_127: 'Purchase Quotation' = Yes shows Purchase > Quotation after the page refresh
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, settings, menu, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Settings icon -> Control Room -> Configure -> search 'Quotation' -> Purchase Quotation = Yes -> ESC -> Save
//   - KB: careportal:307787#0
// Expected:
//   - Alert 'Changes in Control Room Setting, Page Needs to be Refresh'; after refresh Purchase > Quotation is shown; No hides it
// Destructive: yes
// spec-hash: 92b6dc87d6275beb
import { test, expect } from '../../lib/fixtures';

test('\'Purchase Quotation\' = Yes shows Purchase > Quotation after the page refresh → in QA GST Billing General → Alert \'Changes in Control Room Setting, Page Needs to be Refresh\'; af…', { tag: ['@TC_CPUR_127', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_127', createsData: false });
  await app.useCompany('QA GST Billing General', { preconds: ['Purchase Quotation = Yes'] });
  // Precondition: Purchase Quotation = Yes
  await app.ensureSetting('Purchase Quotation = Yes', { optionalEnv: true });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.setSetting('Purchase Quotation = Yes');
  await app.press('Alt+h');
  await app.sleep(3);
  // Side menu: fold the other group
  await app.click('xpath=//ul[@id="ul_id"]/li/a[starts-with(@href,"#menu-2-")]');
  await app.sleep(1);
  // Side menu: open group
  await app.click('xpath=//ul[@id="ul_id"]/li/a[starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase menu is open (Bill shown)
  await app.assertVisible('xpath=//a[@title="Bill" and starts-with(@id,"menu-3-")]');
  // Purchase > Quotation shown
  await app.assertVisible('xpath=//a[@title="Quotation" and starts-with(@id,"menu-3-")]');
  await app.screenshot('TC_CPUR_127_yes');
  await app.setSetting('Purchase Quotation = No');
  await app.press('Alt+h');
  await app.sleep(3);
  // Side menu: fold the other group
  await app.click('xpath=//ul[@id="ul_id"]/li/a[starts-with(@href,"#menu-2-")]');
  await app.sleep(1);
  // Side menu: open group
  await app.click('xpath=//ul[@id="ul_id"]/li/a[starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase menu is open (Bill shown)
  await app.assertVisible('xpath=//a[@title="Bill" and starts-with(@id,"menu-3-")]');
  // Purchase > Quotation not in the menu
  await app.assertNotVisible('xpath=//a[@title="Quotation" and starts-with(@id,"menu-3-")]');
  await app.screenshot('TC_CPUR_127_no');
  await app.cleanup(async () => {
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
