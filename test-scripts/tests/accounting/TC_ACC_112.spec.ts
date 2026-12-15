// TC_ACC_112: Remove Bill-Time Payment
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/outstanding-advance.md OA-046
//   - Scenario: Bill Amount = ₹1,000 / Paid at save = ₹300
//   - Manual steps: Edit bill / Remove payment / Save bill
// Expected:
//   - Outstanding: 1000
//   - Advance: 0
// Destructive: yes
// spec-hash: dad55daa782664dd
import { test, expect } from '../../lib/fixtures';

test('Remove Bill-Time Payment → in QA Billing General → set Mode of Payment required in Sale = Yes → pick QA_Pg_12 → save → set Mode of Payment required in Sale = No → Outstanding: 1000', { tag: ['@TC_ACC_112', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_112', createsData: true });
  await app.useCompany('QA Billing General');
  // Saving a bill opens Mode Of Payment
  await app.setSetting('Mode of Payment required in Sale = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Bill-A number
  await app.readValue('[formcontrolname="entryNo"]', 'b');
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_12', { insideModal: true });
  await app.sleep(2.5);
  // Party QA_Pg_12 (Bill By Bill)
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Pg_12');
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
  await app.press('1', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '10');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  // Rate 100
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  // Value 1000.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"1,000.00") or contains(.,"1000.00")]');
  await app.clickText('Bill No.');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.sleep(2);
  await app.waitText('Mode Of Payment');
  await app.press('Control+A', { target: '#txt-amount-0' });
  await app.press('3', { target: '#txt-amount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-amount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-amount-0' });
  await app.sleep(0.3);
  // Cash Account 300 at bill time
  await app.press('Enter', { target: '#txt-amount-0' });
  await app.sleep(1);
  // Save payment
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // If Bill Adjustment opens: save as proposed
  await app.press('F10', { optional: true });
  // E-Way detail popup, if shown
  await app.press('Escape', { optional: true });
  // Print popup = bill saved
  await app.waitText('Select Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill (only to reach Select Party + F8)
  await app.press('Alt+n', { note: 'New sale bill (only to reach Select Party + F8)' });
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  // Highlight QA_Pg_12
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_12', { insideModal: true });
  await app.sleep(2);
  // F8 Outstanding of the highlighted party (bill-wise)
  await app.press('F8');
  await app.waitText('Outstanding');
  await app.sleep(3);
  // Bill-A outstanding 700.00
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[normalize-space()="{ctx.b}"]][.//div[@col-id][normalize-space()="700.00" or normalize-space()="700.00"]]');
  await app.screenshot('outstanding');
  await app.cleanup(async () => {
    // Close Outstanding
    await app.press('Escape');
    await app.sleep(1.5);
    // Close Select Party
    await app.press('Escape', { note: 'Close Select Party' });
    await app.sleep(1.5);
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Sale bill list
  await app.press('Alt+M');
  await app.sleep(5);
  // Edit (pencil) Bill-A
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.b}"]]//button[contains(@class,"edit")]');
  await app.sleep(4);
  // Alert! if shown
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok" or normalize-space()="OK"]', { optional: true, insideModal: true });
  // Modify if opened read-only
  await app.press('F3', { optional: true });
  await app.sleep(2);
  // Bill-A opens with its line
  await app.waitText('QA_Item_GST12');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.waitText('Mode Of Payment');
  await app.press('Control+A', { target: '#txt-amount-0' });
  await app.press('0', { target: '#txt-amount-0' });
  await app.sleep(0.3);
  // Cash 0: payment removed
  await app.press('Enter', { target: '#txt-amount-0' });
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  await app.sleep(2);
  // Bill Adjustment, if it opens
  await app.press('F10', { optional: true });
  await app.waitText('Select Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill (only to reach Select Party + F8)
  await app.press('Alt+n', { note: 'New sale bill (only to reach Select Party + F8)' });
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  // Highlight QA_Pg_12
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_12', { insideModal: true });
  await app.sleep(2);
  // F8 Outstanding of the highlighted party (bill-wise)
  await app.press('F8');
  await app.waitText('Outstanding');
  await app.sleep(3);
  // Bill-A outstanding 1,000.00
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[normalize-space()="{ctx.b}"]][.//div[@col-id][normalize-space()="1,000.00" or normalize-space()="1000.00"]]');
  await app.screenshot('outstanding');
  await app.cleanup(async () => {
    // Close Outstanding
    await app.press('Escape');
    await app.sleep(1.5);
    // Close Select Party
    await app.press('Escape', { note: 'Close Select Party' });
    await app.sleep(1.5);
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    // Back (runner also restores)
    await app.setSetting('Mode of Payment required in Sale = No');
  });
});
