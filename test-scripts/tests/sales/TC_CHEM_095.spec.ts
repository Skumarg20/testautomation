// TC_CHEM_095: M.R Required In Sale Return / Sale Challan / Receipt show the MR field on those screens
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:chemist, mr, settings, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: M.R Required In Sale Return (CR 4518), In Sale Challan (CR 4519), In Receipt, In Stock Issue = Yes (crawl: Chemist all Yes)
//   - KB: registry:setting:4518, 4519 (key MrRequiredInSaleReturn / MrRequiredInSaleChallan, 0 Angular uses found)
//   - Open question: registry shows no Angular use of 4518/4519; confirm the MR field really follows these settings
// Expected:
//   - MR field visible on Sale Return, Sale Challan, Receipt and Stock Issue when Yes; hidden when No
// Destructive: yes
// spec-hash: 76a00d131616014a
import { test, expect } from '../../lib/fixtures';

test('M.R Required In Sale Return / Sale Challan / Receipt show the MR field on those… → in QA Chemist → set M.R.Master = Yes → MR field visible on Sale Return, Sale Challan, Receipt and Stock Issu…', { tag: ['@TC_CHEM_095', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_095', createsData: false });
  await app.useCompany('QA Chemist', { preconds: ['In Stock Issue = Yes'] });
  // Precondition: In Stock Issue = Yes
  await app.ensureSetting('In Stock Issue = Yes', { optionalEnv: true, note: 'Precondition: In Stock Issue = Yes' });
  // M.R. master on
  await app.setSetting('M.R.Master = Yes');
  await app.setSetting('M.R Required In Sale Return = Yes');
  await app.setSetting('M.R Required In Sale Challan = Yes');
  await app.setSetting('M.R Required In Receipt = Yes');
  await app.setSetting('M.R Required In Stock Issue = Yes');
  await app.openScreen('sale_return');
  await app.sleep(3);
  // Bill Details window
  await app.waitText('Returns of Bills');
  // Close Bill Details
  await app.press('Escape');
  await app.sleep(1);
  // sale_return: M.R. field shown
  await app.assertVisible('[formcontrolname="mrName"]');
  await app.screenshot('TC_CHEM_095_sale_return_on');
  await app.cleanup(async () => {
    // Leave the bill
    await app.press('Alt+H');
    // Transaction data will be loss? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Dashboard, nothing saved
    await app.waitText('Net Sale');
  });
  await app.openScreen('sale_challan');
  await app.sleep(3);
  // sale_challan: M.R. field shown
  await app.assertVisible('[formcontrolname="mrName"]');
  await app.screenshot('TC_CHEM_095_sale_challan_on');
  await app.cleanup(async () => {
    // Leave the bill
    await app.press('Alt+H');
    // Transaction data will be loss? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Dashboard, nothing saved
    await app.waitText('Net Sale');
  });
  await app.openScreen('receipt');
  await app.sleep(3);
  // receipt: M.R. field shown
  await app.assertVisible('[formcontrolname="mrName"]');
  await app.screenshot('TC_CHEM_095_receipt_on');
  await app.cleanup(async () => {
    // Leave the bill
    await app.press('Alt+H');
    // Transaction data will be loss? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Dashboard, nothing saved
    await app.waitText('Net Sale');
  });
  await app.openScreen('sale_stock_issue');
  await app.sleep(3);
  // sale_stock_issue: M.R. field shown
  await app.assertVisible('[formcontrolname="mrName"]');
  await app.screenshot('TC_CHEM_095_sale_stock_issue_on');
  await app.cleanup(async () => {
    // Leave the bill
    await app.press('Alt+H');
    // Transaction data will be loss? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Dashboard, nothing saved
    await app.waitText('Net Sale');
  });
  await app.setSetting('M.R Required In Sale Return = No');
  await app.setSetting('M.R Required In Sale Challan = No');
  await app.setSetting('M.R Required In Receipt = No');
  await app.setSetting('M.R Required In Stock Issue = No');
  await app.openScreen('sale_return');
  await app.sleep(3);
  // Bill Details window
  await app.waitText('Returns of Bills');
  // Close Bill Details
  await app.press('Escape');
  await app.sleep(1);
  // sale_return: M.R. field hidden
  await app.assertNotVisible('[formcontrolname="mrName"]');
  await app.screenshot('TC_CHEM_095_sale_return_off');
  await app.cleanup(async () => {
    // Leave the bill
    await app.press('Alt+H');
    // Transaction data will be loss? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Dashboard, nothing saved
    await app.waitText('Net Sale');
  });
  await app.openScreen('sale_challan');
  await app.sleep(3);
  // sale_challan: M.R. field hidden
  await app.assertNotVisible('[formcontrolname="mrName"]');
  await app.screenshot('TC_CHEM_095_sale_challan_off');
  await app.cleanup(async () => {
    // Leave the bill
    await app.press('Alt+H');
    // Transaction data will be loss? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Dashboard, nothing saved
    await app.waitText('Net Sale');
  });
  await app.openScreen('receipt');
  await app.sleep(3);
  // receipt: M.R. field hidden
  await app.assertNotVisible('[formcontrolname="mrName"]');
  await app.screenshot('TC_CHEM_095_receipt_off');
  await app.cleanup(async () => {
    // Leave the bill
    await app.press('Alt+H');
    // Transaction data will be loss? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Dashboard, nothing saved
    await app.waitText('Net Sale');
  });
  await app.openScreen('sale_stock_issue');
  await app.sleep(3);
  // sale_stock_issue: M.R. field hidden
  await app.assertNotVisible('[formcontrolname="mrName"]');
  await app.screenshot('TC_CHEM_095_sale_stock_issue_off');
  await app.cleanup(async () => {
    // Leave the bill
    await app.press('Alt+H');
    // Transaction data will be loss? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Dashboard, nothing saved
    await app.waitText('Net Sale');
  });
});
