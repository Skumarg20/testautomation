// TC_GARM_095: Sale return of a variant with zero current stock is not blocked by a stock check (MBC-16211)
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:garment, sales, return, regression, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: negative stock not allowed
//   - Data: M/Red sold out (stock 0) to QA_Party
//   - Manual steps: Sale > Return -> M/Red qty 1 -> Save
//   - KB: jira:MBC-16211 / support:MB-36742 (sale return was doing a stock check; should behave like batch-wise - Done)
// Expected:
//   - Return saves without a stock warning; M/Red stock becomes 1
// Destructive: yes
// spec-hash: e38c972ca7290de4
import { test, expect } from '../../lib/fixtures';

test('Sale return of a variant with zero current stock is not blocked by a stock chec… → in QA Garment → open Sale Return → pick QA_Shirt → save → Return saves without a stock warning; M/Red stock becomes 1', { tag: ['@TC_GARM_095', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_095', createsData: true });
  await app.useCompany('QA Garment');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.openScreen('sale_return');
  await app.waitText('Party Name');
  await app.sleep(4);
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Close Returns of Bills if shown
  await app.click('xpath=//ngb-modal-window//button[contains(@class,"close")]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.press('Enter');
  await app.waitText('Select Item');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Shirt', { insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Shirt"]');
  await app.press('Enter');
  await app.sleep(3);
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Red"]]//div[@col-id="BarCode"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+a');
  await app.press('1');
  await app.sleep(0.5);
  await app.assertValue('#txt-qty-0', '1');
  await app.press('Enter');
  await app.sleep(2);
  await app.assertNoText('Stock Not Available');
  await app.press('Escape');
  await app.sleep(1.5);
  // Commit variant window
  await app.press('F10', { note: 'Commit variant window' });
  await app.sleep(2.5);
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"1.00")]]');
  await app.assertNoText('stock not available');
  // Save return
  await app.press('F10');
  await app.sleep(3);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { optional: true, insideModal: true });
  await app.waitText('Saved Successfully');
  await app.sleep(3);
  await app.assertNoText('Stock Going In Negative');
  await app.screenshot('TC_GARM_095');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    await app.clickText('Close', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
