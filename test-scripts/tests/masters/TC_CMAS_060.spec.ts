// TC_CMAS_060: Set Min Qty, Max Qty, Reorder Days and Reorder Qty on an item
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, positive, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: item QA_Item_MinMax
//   - Manual steps: Item list -> QA_Item_MinMax -> Edit -> Advance Info -> Quantity -> Min 2, Max 100, Reorder Days 10, Reorder Qty 10 -> Update
//   - KB: careportal:297130, careportal:296541
// Expected:
//   - Values are saved and shown on reopening
// Destructive: yes
// spec-hash: dc100141ed47389d
import { test, expect } from '../../lib/fixtures';

test('Set Min Qty, Max Qty, Reorder Days and Reorder Qty on an item → in QA Billing General → pick QA_Itm_060 → save → Values are saved and shown on reopening', { tag: ['@TC_CMAS_060', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_060', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Product
  await app.fill('#txtProduct', 'QA_Itm_060');
  // Unit 1st
  await app.click('#unit');
  await app.sleep(1);
  // PCS
  await app.press('P');
  await app.press('C');
  await app.press('S');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  // Unit in Decimal
  await app.press('Enter');
  await app.sleep(1);
  // Cursor on HSN/SAC
  await app.assertVisible('#hsn:focus');
  // HSN list
  await app.press('Space');
  await app.sleep(2);
  // Take 12345678
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#hsn', '12345678');
  // Tax Category: GST Sale - 12%
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press(' ');
  await app.press('S');
  await app.press('a');
  await app.press('l');
  await app.press('e');
  await app.press(' ');
  await app.press('-');
  await app.press(' ');
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#taxxCategory', 'GST Sale - 12%');
  // Cursor on Company
  await app.assertVisible('#txtcompName:focus');
  // Company: Others
  await app.press('O');
  await app.press('t');
  await app.press('h');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
  // F10 Save
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  // Saved: asks whether to add opening stock
  await app.waitText('Do you want to add item Opening', { note: 'Saved: asks whether to add opening stock' });
  // No opening stock
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  // Leave the next blank Create Item form
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Search
  await app.fill('input[placeholder="Search here.."]', 'QA_Itm_060');
  await app.sleep(3);
  // Item is the selected first row
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][@row-index="0"]//div[normalize-space()="QA_Itm_060"]');
  // F3 = Modify
  await app.press('F3');
  await app.waitText('Modify Item');
  await app.sleep(2);
  await app.assertValue('#txtProduct', 'QA_Itm_060');
  // Advance Info
  await app.clickText('Advance Info');
  await app.sleep(1.5);
  // Quantity section
  await app.clickText('Quantity');
  await app.sleep(1.5);
  await app.fill('[formcontrolname="MinimumQuantity"]', '2');
  await app.fill('[formcontrolname="MaximumQuantity"]', '100');
  await app.fill('[formcontrolname="ReorderDays"]', '10');
  await app.fill('[formcontrolname="ReorderQuantity"]', '10');
  // Update
  await app.press('F10');
  // Toast Record updated successfully
  await app.waitText('updated successfully');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Search
  await app.fill('input[placeholder="Search here.."]', 'QA_Itm_060');
  await app.sleep(3);
  // Item is the selected first row
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][@row-index="0"]//div[normalize-space()="QA_Itm_060"]');
  // F3 = Modify
  await app.press('F3');
  await app.waitText('Modify Item');
  await app.sleep(2);
  await app.assertValue('#txtProduct', 'QA_Itm_060');
  await app.clickText('Advance Info');
  await app.sleep(1.5);
  await app.clickText('Quantity');
  await app.sleep(1.5);
  await app.assertValue('[formcontrolname="MinimumQuantity"]', '2');
  await app.assertValue('[formcontrolname="MaximumQuantity"]', '100');
  await app.assertValue('[formcontrolname="ReorderDays"]', '10');
  await app.assertValue('[formcontrolname="ReorderQuantity"]', '10');
  await app.screenshot('TC_CMAS_060');
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    // Item list (clean-up)
    await app.press('Alt+i');
    await app.waitText('Item List');
    await app.sleep(2);
    await app.fill('input[placeholder="Search here.."]', 'QA_Itm_060');
    await app.sleep(3);
    // Click the row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm_060"]]', { optional: true });
    // Delete it (clean-up so the case can run again)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm_060"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
