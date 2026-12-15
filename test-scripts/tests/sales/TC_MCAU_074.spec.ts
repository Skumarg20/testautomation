// TC_MCAU_074: Sale serial/parameter window: row qty above 1 for a unique-value item is reset to 1
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:mobile, trade:computer, sales, negative, boundary, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: sale parameter window of a unique-value (IMEI) item -> enter 2 in a row qty
//   - KB: 14-cross-feature-interactions.md (warning 'Unique value setup is configured,Quantity can not be greater than 1.'; sale.parameterinvetory.component.ts:960-966)
// Expected:
//   - Warning 'Unique value setup is configured,Quantity can not be greater than 1.' and qty becomes 1
// Destructive: yes
// spec-hash: e707ef915f350c99
import { test, expect } from '../../lib/fixtures';

test('Sale serial/parameter window: row qty above 1 for a unique-value item is reset… → in QA Mobile Trade → open Dashboard → Warning \'Unique value setup is configured,Quantity can not be greater…', { tag: ['@TC_MCAU_074', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_074', createsData: false });
  await app.useCompany('QA Mobile Trade');
  await app.openScreen('dashboard');
  await app.waitText('Net Sale');
  await app.assertSetting('Parameters wise Inventory = Yes');
  await app.openScreen('sale_bill');
  await app.sleep(4);
  // Close whichever popup is open
  await app.press('Escape');
  await app.sleep(1);
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true });
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  await app.sleep(2);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'Samsung A15 8/128', { insideModal: true });
  await app.sleep(2);
  // Take the serial item
  await app.press('Enter');
  // Serial / parameter window opens
  await app.waitText('Selected Product Parameters');
  await app.sleep(2);
  // Select the first serial row
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@role="row"][@row-index="0"]//div[@role="gridcell"][1]', { insideModal: true, note: 'Select the first serial row' });
  // Qty cell of that serial
  await app.dblclick('xpath=(//ngb-modal-window)[last()]//div[@role="row"][@row-index="0"]//div[@role="gridcell"][contains(translate(@col-id,"QTY","qty"),"qty")]', { insideModal: true });
  await app.press('Control+a');
  // Qty 2
  await app.press('2');
  await app.press('Enter');
  // Unique value warning
  await app.waitText('Quantity can not be greater than 1');
  await app.assertText('Unique value setup is configured');
  await app.screenshot('TC_MCAU_074');
  await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok"]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Qty reset to 1
  await app.assertVisible('xpath=(//ngb-modal-window)[last()]//div[@role="row"][@row-index="0"]//div[@role="gridcell"][contains(translate(@col-id,"QTY","qty"),"qty")][starts-with(normalize-space(),"1")]');
  await app.cleanup(async () => {
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.closeForm({ optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
