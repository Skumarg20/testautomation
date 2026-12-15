// TC_CSAL_070: Bill Adjustment window after saving a credit bill can be skipped with Esc
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, payment, passed
// Preconditions:
//   - Data: party with an unadjusted receipt/credit note
//   - Manual steps: bill -> Tab -> Save
//   - KB: careportal:303026
//   - Data (made by the steps): receipt of 150 from QA_Pg_11 kept as Advance (Reference Type = Advance), so the party has an unadjusted receipt
//   - Setting as found: Cursor wait on Additional Ledgers in Billing = Wait on Tab (Tab passes the Additional Details line, then the next Tab on the blank item line saves)
// Expected:
//   - 'Bill Adjustment' window appears; Esc closes it and the bill stays saved without adjustment
// Destructive: yes
// spec-hash: 84f3baa8cccae49b
import { test, expect } from '../../lib/fixtures';

test('Bill Adjustment window after saving a credit bill can be skipped with Esc → in QA Billing General → pick QA_Pg_11 → save → \'Bill Adjustment\' window appears; Esc closes it and the bill stays sa…', { tag: ['@TC_CSAL_070', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_070', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New receipt
  await app.press('Alt+r');
  await app.waitText('Receipt Voucher');
  await app.sleep(4);
  // Receipt Mode Cash Account
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Space', { target: '#txt-ledgerLinkID-0' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_11', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_11"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('1', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('5', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 150 (on account)
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Reference Type = Advance (keep the receipt unadjusted)
  await app.select('#drpRefType', 'Advance', { insideModal: true });
  await app.sleep(1.5);
  // Save the adjustment window (Advance 150)
  await app.press('F10');
  await app.sleep(2);
  // 'Amount will be transfered into Advance' (shown when the party already has an advance): Proceed
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(2.5);
  // Save the receipt (unadjusted advance for the party)
  await app.click('xpath=//button[contains(normalize-space(),"F10") and contains(normalize-space(),"Save")]');
  await app.sleep(3);
  // Receipt saved (form cleared)
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="ledgerLinkID" and contains(.,"QA_Pg_11")]');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.readValue('[formcontrolname="entryNo"]', 'b');
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_11', { insideModal: true });
  await app.sleep(2.5);
  // Party QA_Pg_11
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_11"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Pg_11');
  await app.sleep(2);
  // Product cell (closes an auto-opened list)
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('2', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '2');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  // leave the grid (cursor to the header)
  await app.press('Tab');
  await app.sleep(2);
  // Blank row after the item
  await app.click('xpath=(//div[@row-index="1"]//div[@col-id="itemLinkID"])[1]');
  await app.sleep(1.5);
  // Tab: cursor to Additional Details
  await app.press('Tab');
  await app.sleep(3);
  await app.press('Tab');
  await app.sleep(3);
  // Tab at the end of the bill = save; opens Bill Adjustment
  await app.press('Tab');
  // Bill Adjustment window with the party's unadjusted receipt
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Reference Type (Agst Ref) shown
  await app.assertVisible('#drpRefType');
  // Unadjusted receipt 150.00 Cr listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and contains(.,"150.00 Cr")]');
  await app.screenshot('TC_CSAL_070');
  // Esc: skip the adjustment
  await app.press('Escape');
  await app.sleep(4);
  // Bill Adjustment window closed
  await app.assertNotVisible('xpath=//ngb-modal-window//*[normalize-space()="Bill Adjustment"]');
  // save goes on: E-Way Detail popup
  await app.waitText('E-Way Bill No.');
  // Esc: no e-way details
  await app.press('Escape');
  await app.sleep(4);
  // Print popup = bill saved
  await app.waitText('Select Format');
  // Close the Print popup
  await app.press('Escape');
  await app.sleep(3);
  // Close
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+M');
  await app.sleep(6);
  // Bill saved (listed) without adjustment
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.b}"]][contains(.,"QA_Pg_11")][contains(.,"200.00")]');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
