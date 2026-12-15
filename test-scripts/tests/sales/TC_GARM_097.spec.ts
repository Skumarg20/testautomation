// TC_GARM_097: Sale return quantity of a variant above the quantity sold to that party
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:garment, sales, return, negative, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: QA_Party bought S/Black x2
//   - Manual steps: Sale > Return -> S/Black qty 3
//   - Open question: no KB rule for returning more than sold per variant. Re-check 2026-11-17: no rule found; jira:MBC-14377 / MBC-15917 (Done) changed parameter-wise sale return so qty is no longer capped at the available stock - silent on the qty sold to the party
// Expected:
//   - Record whether the extra qty is refused
// Destructive: yes
// spec-hash: 62ac8e9e2c78ac8c
import { test, expect } from '../../lib/fixtures';

test('Sale return quantity of a variant above the quantity sold to that party → in QA Garment → open Sale Return → pick QA_Shirt → save → Record whether the extra qty is refused', { tag: ['@TC_GARM_097', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_097', createsData: true });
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
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Black"]]//div[@col-id="BarCode"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+a');
  await app.press('3');
  await app.sleep(0.5);
  await app.assertValue('#txt-qty-0', '3');
  await app.press('Enter');
  await app.sleep(2);
  await app.screenshot('TC_GARM_097_after_qty');
  await app.press('Escape');
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(2.5);
  // Try to save return
  await app.press('F10');
  await app.sleep(3);
  // Gap check: qty 3 > 2 sold should not save
  await app.assertNoText('Saved Successfully');
  await app.screenshot('TC_GARM_097');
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
