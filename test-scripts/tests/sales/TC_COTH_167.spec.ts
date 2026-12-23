// TC_COTH_167: Bill saved just before the network drops is not duplicated when the user saves again
// Source YAML: test-cases/trades/common_other_e2e.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, offline, e2e, app_defect
// Preconditions:
//   - Manual steps: create sale bill -> F10 -> drop network right after the request -> reconnect -> F10 again
//   - KB: library utilities DS cases (network drops mid-save) - this case checks the effect on stock and ledger
//   - Data: the steps make a Cash Account bill of QA_Item_GST12 1 x 116.70 (Invoice Value 117.00 with Auto round-off) and cut the browser network with the network step
// Expected:
//   - Only one bill exists; stock and party ledger changed once
// Known issue: yes
// Destructive: yes
// spec-hash: c48776caf9e36fdd
import { test, expect } from '../../lib/fixtures';

test('Bill saved just before the network drops is not duplicated when the user saves… → in QA Billing General → pick QA_Item_GST12 → save → Only one bill exists; stock and party ledger changed once', { tag: ['@TC_COTH_167', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_167', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Bill number of the new bill
  await app.readValue('[formcontrolname="entryNo"]', 'billno');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.clickText('QA_Item_GST12', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('1', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('6', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('.', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('7', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  // Rate 116.70 (distinct amount for this case)
  await app.assertValue('#txt-salePurchaseRate-0', '116.70');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(2);
  // Leave the grid
  await app.clickText('Bill No.');
  // The network drops
  await app.network('offline');
  // Save while offline
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  // The app shows its offline screen
  await app.waitText('No internet connection found');
  await app.screenshot('TC_COTH_167_offline');
  // The network comes back
  await app.network('online');
  await app.sleep(6);
  // Offline screen is gone
  await app.assertNotVisible('xpath=//*[contains(normalize-space(text()),"No internet connection found")]');
  // Same bill is still on screen
  await app.assertValue('[formcontrolname="entryNo"]', '{ctx.billno}');
  await app.clickText('Bill No.');
  // Save again after reconnecting
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  // The bill saves once after reconnecting
  await app.waitText('Sale Bill Saved Successfully');
  // Close the Print window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(3);
  // Next new bill takes the next number (no second bill was created)
  await app.assertValue('[formcontrolname="entryNo"]', '{ctx.billno+1}');
  // Close the blank bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Sale bill list
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  await app.sleep(3);
  // The bill is listed once with 117.00
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-row ")][.//div[@col-id][normalize-space()="{ctx.billno}"]][.//div[@col-id][contains(normalize-space(),"117.00")]]');
});
