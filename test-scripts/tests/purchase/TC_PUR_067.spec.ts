// TC_PUR_067: Save purchase, then GSTR-2 / 3B ITC for the month rises by the CGST+SGST (or IGST)
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase.md PU-03 (UNVERIFIED (needs saved bill; GSTR-3B grid not seen))
//   - GSTR-3B month in the steps = the current month (computed at run time)
// Expected:
//   - GSTR-3B 4(A)(5) All other ITC for the month rises by the purchase CGST and SGST (48.00 each); IGST unchanged
// Destructive: yes
// spec-hash: 21ccac394616fcb9
import { test, expect } from '../../lib/fixtures';
import * as pur from '../../lib/purchaseSteps';

test('Save purchase, then GSTR-2 / 3B ITC for the month rises by the CGST+SGST (or IG… → in QA GST Pharma Distribution → save → GSTR-3B 4(A)(5) All other ITC for the month rises by the purchase CGS…', { tag: ['@TC_PUR_067', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_067', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Pharma Distribution');
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open GSTR-3B
  await app.clickText('GSTR-3B', { exact: true });
  // 'GST Return 3B' window
  await app.waitText('GST RETURN 3B');
  // Month: the current month
  // live 19-Dec-2026 (run 2): the month was fixed to 'Nov' (written in November); the bill is dated today, so use the current month
  await app.select('#filterType', new Date().toLocaleString('en-US', { month: 'short' }), { insideModal: true });
  // OK
  await app.click('#btn-OK', { insideModal: true });
  await app.waitText('Eligible ITC');
  await app.sleep(2);
  // Remember 3B All other ITC CentralTax
  await app.readValue('xpath=//div[@role="row"][.//p[contains(@title,"All other ITC")]]//div[@col-id="CentralTax"]', 'cg0');
  // Remember 3B All other ITC StateUtTax
  await app.readValue('xpath=//div[@role="row"][.//p[contains(@title,"All other ITC")]]//div[@col-id="StateUtTax"]', 'sg0');
  // Remember 3B All other ITC IntegratedTax
  await app.readValue('xpath=//div[@role="row"][.//p[contains(@title,"All other ITC")]]//div[@col-id="IntegratedTax"]', 'ig0');
  await app.press('Escape');
  await app.sleep(1);
  await app.press('Alt+H');
  await app.sleep(2);
  // Purchase bill (Alt+P)
  await app.press('Alt+P');
  // Supplier list opens
  await app.waitText('Select Party');
  // Pick QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true, note: 'Pick QA_Supplier_Reg' });
  await app.press('Enter');
  await app.sleep(2);
  // Choose manual entry
  await app.clickText('Start Manual Entry', { insideModal: true, note: 'Choose manual entry' });
  // Invoice No.
  await app.click('xpath=//input[starts-with(@id,"txtentryNo")]');
  // Unique invoice no. for this run
  await app.fill('xpath=//input[starts-with(@id,"txtentryNo")]', '{{batch_no}}');
  await app.readValue('xpath=//input[starts-with(@id,"txtentryNo")]', 'pinv');
  // To the first product cell
  await app.press('Enter');
  await app.sleep(1);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type QA_Item_GST12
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
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  // Item list filtered
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take the item
  await app.press('Enter');
  // Cursor on Batch
  await app.assertVisible('#txt-batchLinkID-0', { note: 'Cursor on Batch' });
  // New batch QAB9
  await app.press('Q', { note: 'New batch QAB9' });
  await app.press('A');
  await app.press('B');
  await app.press('9');
  await app.press('Enter');
  await app.sleep(1);
  // Expiry 12-2028
  await app.press('1');
  await app.press('2');
  await app.press('2');
  await app.press('8');
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 10
  await app.press('1');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Free 0
  await app.press('Enter');
  await app.sleep(1);
  // Rate
  await app.press('Enter');
  await app.sleep(1.2);
  // Rate popup: Don't Store
  await app.press('Enter');
  await app.sleep(1.2);
  // Disc %
  await app.press('Enter');
  await app.sleep(1.5);
  // Batch details (MRP / sale rate)
  await app.waitText('Batch Details', { note: 'Batch details (MRP / sale rate)' });
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.sleep(1);
  // Purchase tax CGST 48.00 (800 x 6%)
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="48.00"]');
  // Tax Info: SGST 48.00
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="48.00"]');
  // Invoice Value 896.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"896.00")]');
  await app.press('F10');
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(1.5);
  // Save
  await app.press('Enter');
  await app.waitText('Bill Adjustment');
  // live 19-Dec-2026 (run 1, fail_step_96): F10 on Bill Adjustment saved the bill at once (no New Ref Proceed), and the
  // next bill's 'Select Party' list opened, so the 'Proceed' click went into its search box. Bill Adjustment: Save, then
  // Proceed / Mode Of Payment only when asked; the save is proven by its toast, not by a 'Select Party' list.
  const said = await pur.saveFromBillAdjustment(app);
  await app.note(`Save: ${said || '(no toast)'}`);
  expect(said, 'the purchase bill is saved').toMatch(/Purchase Bill Saved Successfully/i);
  // Saved: a new purchase bill opens
  await app.waitText('Select Party');
  // Close the party list of the new bill
  await app.press('Escape');
  await app.sleep(1.5);
  // Esc Close the empty bill that opened after the save
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving? -> Yes (when asked)
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open GSTR-3B
  await app.clickText('GSTR-3B', { exact: true });
  // 'GST Return 3B' window
  await app.waitText('GST RETURN 3B');
  // Month: the current month
  // live 19-Dec-2026 (run 2): the month was fixed to 'Nov' (written in November); the bill is dated today, so use the current month
  await app.select('#filterType', new Date().toLocaleString('en-US', { month: 'short' }), { insideModal: true });
  // OK
  await app.click('#btn-OK', { insideModal: true });
  await app.waitText('Eligible ITC');
  await app.sleep(2);
  // After: ITC CGST rose by 48.00
  await app.assertVisible('xpath=//div[@role="row"][.//p[contains(@title,"All other ITC")]]//div[@col-id="CentralTax"][normalize-space()="{ctx.cg0+48}"]');
  // After: ITC SGST rose by 48.00
  await app.assertVisible('xpath=//div[@role="row"][.//p[contains(@title,"All other ITC")]]//div[@col-id="StateUtTax"][normalize-space()="{ctx.sg0+48}"]');
  // IGST unchanged
  await app.assertVisible('xpath=//div[@role="row"][.//p[contains(@title,"All other ITC")]]//div[@col-id="IntegratedTax"][normalize-space()="{ctx.ig0}"]');
  await app.screenshot('TC_PUR_067');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    // Purchase bill list
    await app.openScreen('purchase_list');
    await app.sleep(3);
    // Row of purchase {ctx.pinv}
    await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[contains(normalize-space(),"{ctx.pinv}")]]');
    // Click that row to focus it
    await app.click('xpath=//div[contains(@class,"ag-row")][.//div[contains(normalize-space(),"{ctx.pinv}")]]//div[@col-id][3]');
    await app.sleep(1);
    // Focused row is purchase {ctx.pinv}
    await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[contains(@class,"ag-cell-focus")]][.//div[contains(normalize-space(),"{ctx.pinv}")]]');
    // Row menu (three dots) of the focused row
    await app.click('xpath=//div[contains(@class,"ag-row")][.//div[contains(@class,"ag-cell-focus")]][.//div[contains(normalize-space(),"{ctx.pinv}")]]//div[@col-id="1"]//button[3]');
    // Delete
    await app.click('xpath=//a[contains(@class,"dropdown-item")][contains(.,"Delete")]');
    // Confirm delete
    await app.waitText('Do you want to delete');
    // Confirmation names this run's purchase
    await app.assertText('Bill No.- {ctx.pinv}');
    // Yes: remove this run's purchase
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(4);
    // Purchase {ctx.pinv} deleted
    await app.assertNotVisible('xpath=//div[contains(@class,"ag-row")][.//div[contains(normalize-space(),"{ctx.pinv}")]]');
  });
});
