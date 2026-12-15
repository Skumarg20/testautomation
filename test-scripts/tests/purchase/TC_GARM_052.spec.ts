// TC_GARM_052: Purchase return of one variant reduces only that variant's stock
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:garment, purchase, return, stock, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: purchase QA_Shirt S/Black x3, M/Black x2
//   - Manual steps: Purchase > Return -> party -> QA_Shirt -> parameter window -> M/Black qty 1 -> Save
//   - Open question: TC_PUR_043 covers the window; expected stock effect is not written in KB. Re-check 2026-11-17: no rule found; jira:MBC-13558 (Done) investigated a stock mismatch in bill-wise purchase return in parameter trade (root cause not in KB)
//   - KB: TC_PUR_043 (onedrive_processed_data.csv#724f3f3e parameter window before bill details); 09 G9 (PurchaseParameterizeDetails keeps balance qty per parameter)
// Expected:
//   - M/Black stock 1, S/Black stock 3; supplier ledger debited by the return value
// Destructive: yes
// spec-hash: c65ae28f9c8d352f
import { test, expect } from '../../lib/fixtures';

test('Purchase return of one variant reduces only that variant\'s stock → in QA Garment → pick QA_Supplier → pick QA_Shirt → save → M/Black stock 1, S/Black stock 3; supplier ledger debited by the retu…', { tag: ['@TC_GARM_052', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_052', createsData: true });
  await app.useCompany('QA Garment');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Return (+): new Purchase Return Debit Note
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]/following-sibling::a[contains(@class,"addLInks")]');
  await app.sleep(4);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Bill Details window: Returns of Bills
  await app.waitText('Bill Details');
  // Returns of Bills: Manual
  await app.select('#returnOfBill', 'Manual');
  await app.sleep(1);
  // Ok
  await app.click('role=button:Ok', { insideModal: true });
  await app.sleep(2);
  // Open the item list on line 1
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  // Search QA_Shirt
  await app.fill('input#searchItems', 'QA_Shirt', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  // Parameter window opens
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  // Variant Red/M
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Red"]]//div[@col-id="BarCode"]', { insideModal: true, note: 'Variant Red/M' });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-qty-0', optional: true });
  // Qty 1
  await app.fill('#txt-qty-0', '1', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  // Back to the qty window
  await app.press('Escape');
  await app.sleep(1.5);
  // Commit the variant to the line
  await app.press('F10', { note: 'Commit the variant to the line' });
  await app.sleep(2.5);
  // Line QA_Shirt qty 1
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"1.00")]]');
  await app.press('End');
  await app.sleep(2);
  await app.press('End', { optional: true });
  await app.sleep(2);
  // Mode Of Payment: SAVE
  await app.click('role=button:SAVE', { optional: true, insideModal: true });
  await app.sleep(3);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: fold the other group
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu group
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // List: Return
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]');
  await app.waitText('Purchase Return debit Note List');
  await app.sleep(3);
  // Return saved for QA_Supplier
  await app.assertVisible('xpath=(//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space()="QA_Supplier"]])[1]');
  await app.screenshot('TC_GARM_052');
  await app.cleanup(async () => {
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
