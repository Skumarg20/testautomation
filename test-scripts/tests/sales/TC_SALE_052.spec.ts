// TC_SALE_052: Sale Return Challan
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, app_defect
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-010 (Stock row 11)
//   - Group: Stock effect
//   - Manual steps: Create return challan
//   - Needs: any trade
//   - Sale Return Challan = Yes (Control Room; makes Sale > Return Challan visible; was No and was put back to No)
//   - Sale bill 0000008 = cash bill of QA_Item_Exempt x25 (TC_SALE_074 rerun)
//   - The last assertion's number (-77.00) is tied to the stock at that run; the runner cannot keep a before value
// Expected:
//   - Stock is increased for returned qty
// Known issue: yes
// Destructive: yes
// spec-hash: 068bdb8113270f7b
import { test, expect } from '../../lib/fixtures';

test('Sale Return Challan → in QA Grocery → set Sale Return Challan = Yes → save → Stock is increased for returned qty', { tag: ['@TC_SALE_052', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_052', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Grocery');
  // Shows Sale > Return Challan in the menu
  await app.setSetting('Sale Return Challan = Yes');
  // Dashboard
  await app.press('Alt+h');
  await app.sleep(2);
  // Side menu Purchase icon (so the Sale group opens fresh)
  await app.click('xpath=//a[@id="menu146058447"]');
  await app.sleep(1);
  // Side menu Sale icon
  await app.click('xpath=//a[@id="menu112725066"]');
  await app.sleep(1);
  // Sale > Return Challan (+) (open_screen fails in this session)
  await app.click('xpath=//a[@title="Return Challan" and starts-with(@id,"menu-2-")]/following-sibling::a[contains(@class,"addLInks")]');
  await app.waitText('Party Name');
  await app.sleep(2);
  // Party Cash Account -> Bill Details popup
  await app.press('Enter');
  await app.waitText('Returns of Bills');
  await app.press('Control+a', { target: '#txtbillNo' });
  await app.press('0', { target: '#txtbillNo' });
  await app.press('0', { target: '#txtbillNo' });
  await app.press('0', { target: '#txtbillNo' });
  await app.press('0', { target: '#txtbillNo' });
  await app.press('0', { target: '#txtbillNo' });
  await app.press('0', { target: '#txtbillNo' });
  await app.press('8', { target: '#txtbillNo' });
  // Bill No. 0000008 (QA_Item_Exempt x25, 750.00)
  await app.press('Enter', { target: '#txtbillNo' });
  await app.sleep(2);
  // Bill found: amount 750.00
  await app.assertValue('#txttotaliteminvoice', '750.00');
  // Ok
  await app.press('Enter');
  await app.waitText('Loading Bills');
  await app.sleep(1);
  await app.assertText('QA_Item_Exempt');
  // Load the bill lines
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(2);
  // Line QA_Item_Exempt 25 loaded
  await app.assertVisible('xpath=(//div[@row-index="0"]/div[@col-id="itemLinkID" and contains(.,"QA_Item_Exempt")])[1]');
  // Qty cell
  await app.click('xpath=(//div[@row-index="0"]/div[@col-id="unitToEnteredValue"])[1]');
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  await app.press('1', { target: '#txt-unitToEnteredValue-0' });
  // Return only 1 of the bill quantity
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(1);
  // Return value 1 x 30
  await app.assertText('30.00');
  // Save
  await app.press('F10');
  await app.sleep(1);
  // Save (second F10 from Bill Discount)
  await app.press('F10');
  // Saved
  await app.waitText('Saved Successfully');
  await app.screenshot('TC_SALE_052_saved');
  // Close print popup
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(3);
  // Close the Bill Details popup of the next challan (only when it opens)
  await app.click('xpath=//ngb-modal-window//button[contains(@class,"close") or normalize-space()="×"]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Leave the empty challan
  await app.press('Escape');
  await app.sleep(1);
  // Confirm close
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Click the Product cell of row 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Open the item list
  await app.press('Enter', { target: '#txt-itemLinkID-0', note: 'Open the item list' });
  await app.waitText('Sample Item');
  await app.sleep(1);
  await app.screenshot('TC_SALE_052_stock');
  // Expected: stock -78.00 before + 1 returned = -77.00 (value valid only for the QA Grocery state of 2026-11-18 at this run)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_Exempt")]/div[@col-id="Opening"][contains(.,"-77.00")]', { note: 'Expected: stock -78.00 before + 1 returned = -77.00 (value valid only for the QA Grocery state of 2026-11-18 at this run)' });
});
