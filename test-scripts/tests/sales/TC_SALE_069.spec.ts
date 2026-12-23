// TC_SALE_069: Delete Partial converted challan
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-027 (Stock row 28)
//   - Group: Stock effect
//   - Manual steps: Convert Challan to Bill → Delete Challan
//   - Needs: any trade
//   - Settings: Sale Challan = Yes (set by the first steps; No by default in this company - the last steps put it back to No)
//   - Data: QA_Party_069 (created for this case), QA_Item_GST5 with stock
// Expected:
//   - System blocks the delete of a partly converted challan with the message Challan Converted In Bill.; the challan stays listed with its unbilled rest
// Destructive: yes
// spec-hash: 43d379b86cb44168
import { test, expect } from '../../lib/fixtures';

test('Delete Partial converted challan → in QA Computer Hardware → set Sale Challan = Yes → save → set Sale Challan = No → System blocks the delete of a partly converted challan with the messa…', { tag: ['@TC_SALE_069', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_069', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Computer Hardware', { preconds: ['Sale Challan = Yes'] });
  // Precondition: Sale Challan = Yes
  await app.ensureSetting('Sale Challan = Yes', { optionalEnv: true });
  // Sale > Challan and Alt+C
  await app.setSetting('Sale Challan = Yes');
  // New sale challan
  await app.press('Alt+C');
  await app.waitText('Challan No.');
  await app.sleep(3);
  // Party list opens
  await app.waitText('Select Party');
  // Pick QA_Party_069 (QA party only used by this case)
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_069"]', { insideModal: true, note: 'Pick QA_Party_069 (QA party only used by this case)' });
  await app.press('Enter');
  // Cursor on the first Product cell (the item list may open by itself)
  await app.sleep(3);
  // Type QA_Item_GST5 (the item list opens and filters)
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('5');
  await app.sleep(2);
  await app.clickText('QA_Item_GST5', { insideModal: true });
  // Take QA_Item_GST5
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+a');
  // Challan qty 4
  await app.press('4');
  await app.press('Enter');
  await app.sleep(1.5);
  // 4 x 50 = 200
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"200.00")]');
  // Remember the challan number
  await app.readValue('xpath=//input[contains(@formcontrolname,"ntryNo") or contains(@formcontrolname,"billNo")]', 'ch');
  // Save the challan
  await app.press('F10');
  await app.waitText('Select Format');
  // Close the print window
  await app.press('Escape');
  await app.waitText('Select Party');
  await app.press('Escape');
  await app.sleep(1);
  // Close the next empty challan
  await app.press('Escape');
  await app.sleep(2);
  // New Sale Bill
  await app.press('Alt+n');
  await app.sleep(4);
  await app.expectField('party');
  await app.click('[formcontrolname="ledgerName"]');
  await app.waitText('Select Party');
  await app.clickText('QA_Party_069', { insideModal: true });
  await app.press('Enter');
  await app.waitText('Pending Challans of QA_Party_069');
  // The challan just saved
  await app.clickText('{ctx.ch}', { insideModal: true });
  // Tick it
  await app.press('Space');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.waitText('Pending Challan Item');
  // Load the challan item
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  await app.sleep(1);
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+a');
  // Bill only 2 of the 4 (partial conversion)
  await app.press('2');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Bill value 2 x 50 = 100
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"100.00")]');
  // Save the bill
  await app.press('F10');
  await app.waitText('Select Format');
  await app.press('Escape');
  await app.waitText('Select Party');
  await app.press('Escape');
  await app.sleep(1);
  // Close the next empty bill
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(4);
  // Side menu: Purchase (folds Sale)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Sale > Challan (list)
  await app.click('xpath=//a[starts-with(@id,"menu-2-1-") and @title="Challan"]');
  await app.waitText('Sale Challan List');
  // The new challan is listed
  await app.waitText('{ctx.ch}');
  await app.sleep(2);
  // The partly billed challan stays listed with the unbilled rest (2 x 50 = 100)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and starts-with(normalize-space(),"CH")]][.//div[@col-id="tmp_LedgerName" and normalize-space()="QA_Party_069"]][.//div[@col-id="totaliteminvoice" and contains(.,"100.00")]]');
  // Row menu of that challan (Delete / Logs / Convert To Bill)
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="entryNo" and starts-with(normalize-space(),"CH")]][.//div[@col-id="tmp_LedgerName" and normalize-space()="QA_Party_069"]][.//div[@col-id="totaliteminvoice" and contains(.,"100.00")]])[last()]//button[@data-toggle="dropdown"]');
  await app.sleep(2);
  // Delete
  await app.click('xpath=//div[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[contains(normalize-space(),"Delete")]', { insideModal: true });
  // Delete is refused: the challan is (partly) converted into a bill
  await app.waitText('Challan Converted In Bill');
  await app.screenshot('TC_SALE_069');
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(4);
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(3);
  await app.cleanup(async () => {
    // Put Sale Challan back to No (as found)
    await app.setSetting('Sale Challan = No');
    await app.assertSetting('Sale Challan = No');
  });
});
