// TC_PUR_026: Minus (negative) qty entered in the next row of a purchase return
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, boundary, trade:all, app_defect
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase-return-debit-note.md PRD-07 (KB onedrive_processed_data.csv#81c06fae (title and framing only))
//   - Group: J14a Purchase return (Purchase > Return)
//   - Purchase return is not saved; clean-up closes it with Esc -> Yes
// Expected:
//   - Minus qty in the next row is refused (KB Minus Qty doc Q1: setup option, NO by default)
// Known issue: yes
// spec-hash: 670624996e0660fa
import { test, expect } from '../../lib/fixtures';

test('Minus (negative) qty entered in the next row of a purchase return → in QA Mobile Trade → go to /dashboard → Minus qty in the next row is refused (KB Minus Qty doc Q1: setup opti…', { tag: ['@TC_PUR_026', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_026', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Mobile Trade');
  // live 19-Dec-2026 (run 1): the app took -1 in row 2 while this precondition was never set. The expected refusal is the
  // KB 'Minus Qty' setup option = No (default); code-kb: Control Room 4419 'Negative quantity allow in billing' (default F).
  // Run 2 (19-Dec-2026): that setting is NOT on the Control Room screen of QA Mobile Trade (no such label), so it cannot
  // be set or read here; the default is No, so the -1 accepted in run 1 is recorded as an app finding for the reviewer.
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Purchase > Return > Create
  await app.openScreen('purchase_return');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Entry date
  await app.press('Enter');
  await app.sleep(2);
  // Close Bill Details opened for the default party
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="×"]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  // Bill Details step
  await app.waitText('Returns of Bills');
  await app.sleep(1);
  // Returns of Bills: Manual
  await app.select('#returnOfBill', 'Manual');
  await app.sleep(1);
  // Ok
  await app.click('xpath=//ngb-modal-window//button[@id="ok"]', { insideModal: true });
  await app.sleep(2.5);
  // Cursor on line 1 product
  await app.assertVisible('#txt-itemLinkID-0:focus');
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST5');
  // QA_Item_GST5
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST5"]', { insideModal: true });
  await app.sleep(2);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Line 1 qty 2
  await app.press('2', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '2');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Free
  await app.press('Enter');
  await app.sleep(1);
  // Rate
  await app.press('Enter');
  await app.sleep(1);
  // Disc: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor on line 2 product
  await app.assertVisible('#txt-itemLinkID-1:focus');
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST5');
  // QA_Item_GST5
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST5"]', { insideModal: true });
  await app.sleep(2);
  await app.press('Control+a', { target: '#txt-quantity-1' });
  await app.press('-', { target: '#txt-quantity-1' });
  await app.sleep(0.3);
  // Line 2: same item, minus qty -1
  await app.press('1', { target: '#txt-quantity-1' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-1', '-1');
  await app.press('Enter', { target: '#txt-quantity-1' });
  await app.sleep(2);
  await app.screenshot('TC_PUR_026');
  // Expected (KB: Minus Qty setup is NO by default): the minus qty in the next row is refused; app accepts -1.00 and reduces the return to 1 qty / 41.00
  await app.assertNotVisible('xpath=(//div[@row-index="1"]//div[@col-id="quantity"])[1][contains(.,"1.00") and contains(.,"-")]');
  await app.cleanup(async () => {
    // Clean-up: Close the serial window if open
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(3);
    // Close the bill without saving
    await app.closeForm({ optional: true });
    // Yes, exit without saving
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
