// TC_CPUR_062: Purchase list amount equals the amount shown when the same bill is opened
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:all, list, regression, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: saved purchase bill with discount, freight and round off
//   - Manual steps: Purchase > Bill list -> note Amount -> open the bill -> compare Bill Value
//   - KB: jira:MBC-13974, jira:MBC-3087, support:MB-35971
// Expected:
//   - Amount in the list equals the bill value inside the bill
// Destructive: yes
// spec-hash: 5ceab020798ebfff
import { test, expect } from '../../lib/fixtures';

test('Purchase list amount equals the amount shown when the same bill is opened → in QA GST Billing General → open Purchase List → Amount in the list equals the bill value inside the bill', { tag: ['@TC_CPUR_062', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_062', createsData: false });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  // Purchase > Bill (list)
  await app.openScreen('purchase_list');
  await app.waitText('Invoice No.');
  await app.sleep(3);
  // Period filter
  await app.click('role=button:Today');
  await app.sleep(1);
  await app.click('xpath=//a[normalize-space()="This Month"]');
  await app.sleep(4);
  // Amount column of bill row 1
  await app.readValue('xpath=(//div[@role="row"][.//button[contains(@class,"edit")]])[1]//div[@col-id="totaliteminvoice"]', 'list_amt');
  // Open the bill
  await app.click('xpath=(//div[@role="row"][.//button[contains(@class,"edit")]])[1]//button[contains(@class,"edit")]');
  await app.sleep(4);
  await app.waitText('Invoice Value');
  // Invoice Value inside the bill
  await app.readValue('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")]', 'inv_val');
  // List amount equals the Invoice Value
  await app.assertSame('{ctx.list_amt}', '{ctx.inv_val}');
  await app.screenshot('TC_CPUR_062');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1.5);
    await app.press('Escape');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
