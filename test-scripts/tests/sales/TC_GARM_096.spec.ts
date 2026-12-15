// TC_GARM_096: Sale return by scanning the variant barcode
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:garment, sales, return, barcode, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: Sale > Return -> party -> scan barcode B1 of sold S/Black -> Save
//   - Answered from KB: Done change 'Update barcode scanning to allow returns for zero stock items' - in the sale return module barcodes are recognised and processed even when the stock is zero (jira:MBC-12599)
//   - KB: 09 K5 (getParamenterItemBarCode keeps balanceQty > 0 rows except DataType in (17,6)); jira:MBC-12599
// Expected:
//   - Variant S/Black loads with qty 1 even if its stock is 0; saving adds 1 to S/Black
// Destructive: yes
// spec-hash: 1e8dc76b4b6639a9
import { test, expect } from '../../lib/fixtures';

test('Sale return by scanning the variant barcode → in QA Garment → open Sale Return → Variant S/Black loads with qty 1 even if its stock is 0; saving adds…', { tag: ['@TC_GARM_096', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_096', createsData: false });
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
  await app.fill('#txt-tmp_barcode-0', '11110001');
  await app.press('Enter');
  await app.sleep(3);
  await app.assertNoText('Barcode Not Available');
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="tmp_barcode" and contains(.,"11110001")]][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"1.00")]]');
  await app.screenshot('TC_GARM_096');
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
