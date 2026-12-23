// TC_CSAL_147: Mode of Payment window can be opened from the Sale Bill list
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, list, payment, passed
// Preconditions:
//   - KB: jira:MBC-1240 (improvement done: shortcut to open Mode of Payment from Sale Bill list); jira:MBC-371 (context menu 'Cash Received / Mode Of Payment' on the Sale Bill list), careportal:304692#0 (shortcut list)
//   - Open question: re-checked KB - jira:MBC-1240 (Done) does not name the key; jira:MBC-371 adds a list context-menu option opening Receipt or Mode of Payment per Control Room; careportal:304692 shortcut list does not include it.
//   - Settings: Mode of Payment required in Sale = Yes set by the steps (was No) and put back by always steps
//   - Data: the steps save a 97.000 bill for QA_Party_Debtor (1 x QA_Item_GST12 at 97) and act on that row
// Expected:
//   - The Sale Bill list row menu > Cash Receive opens Mode of Payment for the focused bill (when Mode of Payment required in Sale = Yes)
// Destructive: yes
// spec-hash: 33258790b7a83ec4
import { test, expect } from '../../lib/fixtures';

test('Mode of Payment window can be opened from the Sale Bill list → in QA Computer Hardware → The Sale Bill list row menu > Cash Receive opens Mode of Payment for…', { tag: ['@TC_CSAL_147', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_147', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Computer Hardware');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Precondition (No in this company; put back at the end)
  await app.setSetting('Mode of Payment required in Sale = Yes');
  await app.press('Alt+H');
  await app.sleep(3);
  // New Sale Bill
  await app.press('Alt+n');
  await app.sleep(5);
  await app.waitText('Select Party');
  await app.sleep(1);
  // Party QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Remember the bill number
  await app.readValue('[formcontrolname="entryNo"]', 'bn');
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.sleep(1);
  // Item list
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
  // Rate 97
  await app.fill('#txt-salePurchaseRate-0', '97', { insideModal: true });
  await app.assertValue('#txt-salePurchaseRate-0', '97');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  // Bill 97.000
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"97.000")]');
  // Save: Mode Of Payment opens
  await app.press('F10');
  await app.assertVisible('#BalanceAdjusted');
  await app.sleep(2);
  // SAVE with nothing received (credit bill)
  await app.click('xpath=//button[normalize-space()="SAVE"]', { insideModal: true });
  // Bill saved
  await app.waitText('Select Format');
  await app.press('Escape');
  await app.sleep(4);
  await app.cleanup(async () => {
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
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Second bill tab, if any
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    // On the dashboard
    await app.waitText('Net Sale');
  });
  // Sale Bill list
  await app.press('Alt+m');
  await app.waitText('Invoice List');
  await app.sleep(3);
  // Focus the row of this run's bill (row menus act on the focused row)
  await app.click('xpath=//div[@row-index][.//div[@col-id="entryNo" and normalize-space()="{ctx.bn}"]]//div[@col-id="entryNo"]');
  await app.sleep(1);
  // Row is the 97.000 bill
  await app.assertVisible('xpath=//div[@row-index][.//div[@col-id="entryNo" and normalize-space()="{ctx.bn}"]]//div[@col-id="totaliteminvoice" and contains(.,"97.000")]');
  // Row menu
  await app.click('xpath=//div[@row-index][.//div[@col-id="entryNo" and normalize-space()="{ctx.bn}"]]//div[@col-id="1"]//button[@data-toggle="dropdown"]');
  await app.sleep(1);
  // Cash Receive
  await app.click('xpath=//div[@row-index][.//div[@col-id="entryNo" and normalize-space()="{ctx.bn}"]]//div[@col-id="1"]//a[normalize-space()="Cash Receive"]');
  // Mode Of Payment window opens for the bill
  await app.assertVisible('#BalanceAdjusted');
  await app.sleep(2);
  // Bill Amount 97.000 (the focused bill)
  await app.assertVisible('xpath=//ngb-modal-window[.//*[normalize-space()="Mode Of Payment"]]//*[contains(normalize-space(text()),"97.000")]');
  await app.screenshot('TC_CSAL_147');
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
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Second bill tab, if any
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    // On the dashboard
    await app.waitText('Net Sale');
    // Put it back (as found)
    await app.setSetting('Mode of Payment required in Sale = No');
    await app.assertSetting('Mode of Payment required in Sale = No');
  });
});
