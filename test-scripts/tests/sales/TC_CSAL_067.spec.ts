// TC_CSAL_067: Cash ledger bill pre-fills the default cash row with the bill amount in Mode of Payment
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, payment, passed
// Preconditions:
//   - Settings: Mode of Payment = Yes; automatic mode of payment on
//   - Manual steps: Cash ledger bill of 500 -> Save
//   - KB: pos-counter-sale.md 5.2 (AutoModeofpayment == T pre-fills default row)
//   - Settings: Mode of Payment required in Sale = Yes set by the steps (was No) and put back by always steps; Auto Pick Amout In Mode Of Payment is not in the Control Room (default T)
//   - Data: Cash Account, QA_Item_GST12 (Sale Rate 100); the bill is not saved
// Expected:
//   - The default cash ledger row already shows 500.00
// Destructive: yes
// spec-hash: 5e9d9cc3bddd6fda
import { test, expect } from '../../lib/fixtures';

test('Cash ledger bill pre-fills the default cash row with the bill amount in Mode of… → in QA Computer Hardware → The default cash ledger row already shows 500.00', { tag: ['@TC_CSAL_067', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_067', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Computer Hardware', { preconds: ['Mode of Payment = Yes'] });
  // Precondition: Mode of Payment = Yes
  await app.ensureSetting('Mode of Payment = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Precondition (No in this company; put back at the end)
  await app.setSetting('Mode of Payment required in Sale = Yes');
  await app.press('Alt+H');
  await app.sleep(3);
  await app.press('Alt+n');
  await app.sleep(5);
  await app.waitText('Select Party');
  // Cash ledger: Cash Account
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="Cash Account"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 5 x 100 = 500
  await app.fill('#txt-quantity-0', '5', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Bill 500.000
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"500.000")]');
  // Save: Mode Of Payment opens
  await app.press('F10');
  // Mode Of Payment window
  await app.assertVisible('#BalanceAdjusted');
  await app.sleep(2);
  // Default row is Cash Account
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"][contains(.,"Cash Account")]');
  // Expected: the default cash row already shows the bill amount 500.000
  await app.assertValue('.modal.show #txt-amount-0 >> nth=0', '500.000');
  // Balance Amount 0.000
  await app.assertValue('#BalanceAdjusted', '0.000', { note: 'Balance Amount 0.000' });
  await app.screenshot('TC_CSAL_067');
  await app.cleanup(async () => {
    // Close Mode Of Payment without saving
    await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Mode Of Payment"]]//button[contains(@class,"close")]', { optional: true, insideModal: true });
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
    // Put it back (as found)
    await app.setSetting('Mode of Payment required in Sale = No');
    await app.assertSetting('Mode of Payment required in Sale = No');
  });
});
