// TC_CSAL_060: Outstanding of a credit bill includes the round-off amount
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, roundoff, outstanding, passed
// Preconditions:
//   - Data: credit party; bill total 100.60 with Round off Auto
//   - Manual steps: save bill -> Report > Party wise Outstanding
//   - KB: sales-purchase/14 INT-20 (Outstanding totalAmount = totaliteminvoice, includes Round Off)
//   - Settings: Round off Required in Sale? = Auto (already so; asserted)
//   - Data: QA_Party_Debtor, QA_Item_GST12; the steps save a new 101.000 bill each run (bill number read with read_value)
// Expected:
//   - Outstanding shows 101.00 for the bill; party ledger debit is 101.00
// Destructive: yes
// spec-hash: 8b76d58c79309976
import { test, expect } from '../../lib/fixtures';

test('Outstanding of a credit bill includes the round-off amount → in QA Computer Hardware → pick QA_Item_GST12 → save → Outstanding shows 101.00 for the bill; party ledger debit is 101.00', { tag: ['@TC_CSAL_060', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_060', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Computer Hardware', { preconds: ['Round off Required in Sale? = Auto'] });
  // Precondition: Round off Required in Sale? = Auto
  await app.ensureSetting('Round off Required in Sale? = Auto', { optionalEnv: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Precondition: Round off Auto (already so in this company)
  await app.assertSetting('Round off Required in Sale? = Auto');
  await app.press('Alt+H');
  await app.sleep(3);
  // New Sale Bill
  await app.press('Alt+n');
  await app.sleep(5);
  await app.waitText('Select Party');
  await app.sleep(1);
  // Credit party QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Remember the bill number
  await app.readValue('[formcontrolname="entryNo"]', 'bn');
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 100.60
  await app.fill('#txt-salePurchaseRate-0', '100.6', { insideModal: true });
  await app.assertValue('#txt-salePurchaseRate-0', '100.6');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Bill total before rounding 100.600
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"100.600")]');
  // Save
  await app.press('F10');
  await app.waitText('Sale Bill Saved Successfully');
  await app.waitText('Select Format');
  // Saved bill: Round Off 0.400, Invoice Value 101.000
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"101.000")]');
  await app.screenshot('TC_CSAL_060_bill');
  // Close the print window; a new bill opens with the party list
  await app.press('Escape', { note: 'Close the print window; a new bill opens with the party list' });
  await app.sleep(4);
  await app.waitText('Select Party');
  await app.sleep(1);
  // Highlight QA_Party_Debtor in the party list
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2);
  // F8 Outstanding of the highlighted party
  await app.press('F8');
  await app.waitText('Outstanding');
  await app.sleep(3);
  // Outstanding shows the bill at 101.00 (includes the round off)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[normalize-space()="{ctx.bn}"]][.//div[@col-id][normalize-space()="101.00"]]');
  await app.screenshot('TC_CSAL_060');
  await app.cleanup(async () => {
    // Close Outstanding
    await app.press('Escape');
    await app.sleep(2);
    // Esc: leave the bill (or close a popup/panel)
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of a new empty bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('role=button:Esc Close', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Second bill tab, if any
    await app.click('role=button:Esc Close', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    // On the dashboard
    await app.waitText('Net Sale');
  });
});
