// TC_CSAL_131: Draft stays in Sale > Draft after the browser page is reloaded (regression MBC-18591)
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, draft, regression, app_defect
// Preconditions:
//   - Manual steps: Save As Draft -> Sale > Draft -> open the draft -> reload the page -> Sale > Draft
//   - KB: jira:MBC-18591 (open: draft disappeared after reload)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - Draft is still listed
// Known issue: yes
// Destructive: yes
// spec-hash: 7682849d9c8d75ac
import { test, expect } from '../../lib/fixtures';

test('Draft stays in Sale > Draft after the browser page is reloaded (regression MBC… → in QA Garment → open Sale Bill → pick QA_Item_GST12 → go to /sale/draft → Draft is still listed', { tag: ['@TC_CSAL_131', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_131', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_GST12"]', { insideModal: true });
  // Take QA_Item_GST12 (rate 100)
  await app.press('Enter');
  await app.sleep(2);
  // Qty cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  // Quantity 9 (900)
  await app.press('9');
  await app.press('Enter');
  await app.sleep(2);
  // Invoice Value 900.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"900.00")]');
  // Save As Draft
  await app.click('xpath=//button[starts-with(@id,"btnDraft")]');
  // App: Bill Saved In Draft Sucessfully
  await app.waitText('Bill Saved In Draft');
  await app.sleep(2);
  await app.press('Alt+h');
  // Leave the emptied form
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Sale > Draft
  await app.goto('/sale/draft');
  await app.waitText('Drafts');
  await app.sleep(3);
  // Draft listed: Cash Account, Sale Bill, 900.00
  await app.assertVisible('xpath=//div[@row-index][contains(.,"Sale Bill")][contains(.,"900.00")]');
  // Select the draft row
  await app.click('xpath=(//div[@row-index][contains(.,"Sale Bill")][contains(.,"900.00")])[1]//div[@col-id="ledgerName" or @col-id="partyName" or @col-id][2]', { note: 'Select the draft row' });
  // Open the draft
  await app.press('Enter');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Draft opened in the bill (900.00)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"900.00")]');
  // Reload the browser page
  await app.reload();
  await app.sleep(8);
  // Sale > Draft again
  await app.goto('/sale/draft');
  await app.waitText('Drafts');
  await app.sleep(5);
  await app.screenshot('TC_CSAL_131');
  // Expected: the draft is still listed (MBC-18591)
  await app.assertVisible('xpath=//div[@row-index][contains(.,"Sale Bill")][contains(.,"900.00")]');
  await app.cleanup(async () => {
    // Clean up: delete the draft
    await app.click('xpath=(//div[@row-index][contains(.,"900.00")])[1]//div[@col-id="status_name"]//button[contains(@class,"del")]', { optional: true });
    await app.waitText('delete hold bill', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
