// TC_PUR_068: Saved bill appears in /purchase/purchasebook/bill with Invoice No., supplier, amount; supplier balance (Payable) rises by bill value
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase.md PU-04 (UNVERIFIED)
//   - Data: QA_Supplier; the steps save their own purchase bill (unique Invoice No.)
// Expected:
//   - Amount equals bill value
// Destructive: yes
// spec-hash: 5e1ed94dee9dc5af
import { test, expect } from '../../lib/fixtures';
import * as pur from '../../lib/purchaseSteps';

test('Saved bill appears in /purchase/purchasebook/bill with Invoice No., supplier, a… → in QA Computer Hardware → pick QA_Item_GST12 → save → Amount equals bill value', { tag: ['@TC_PUR_068', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_068', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA Computer Hardware');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // New Purchase Bill: supplier list shows balances
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // QA_Supplier balance before (Cr)
  const balBefore = await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id][normalize-space()="QA_Supplier"]]//div[@col-id="0"]', 'bal', { note: 'QA_Supplier balance before (Cr)' });
  // Supplier QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Enter manually (only when asked)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  // Supplier invoice no.
  await app.fill('[formcontrolname="entryNo"]', '{{batch_no}}');
  // Remember the supplier invoice no.
  await app.readValue('[formcontrolname="entryNo"]', 'pinv');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  // Store: Main Store
  await app.press('Enter', { target: 'input[id^="txtStore"]' });
  await app.sleep(2);
  // Cursor on the first Item cell
  await app.assertVisible('#txt-itemLinkID-0:focus');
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
  // Cursor in Free
  await app.assertVisible('#txt-free-0:focus');
  // Free 0
  await app.fill('#txt-free-0', '0', { insideModal: true });
  await app.assertValue('#txt-free-0', '0');
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  // Rate 80
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  // Save the purchase
  await app.press('F10');
  await app.sleep(3);
  // Confirm Bill Value
  await app.press('Enter');
  await app.waitText('Bill Adjustment');
  await app.sleep(1);
  // Bill Adjustment: Save, then Proceed / Mode Of Payment only when asked (as TC_PUR_067, 19-Dec-2026); the save is
  // proven by its toast: a 'Select Party' list also opens over Mode Of Payment, so it is not a proof of the save
  const said = await pur.saveFromBillAdjustment(app);
  await app.note(`Save: ${said || '(no toast)'}`);
  expect(said, 'the purchase bill is saved').toMatch(/Purchase Bill Saved Successfully/i);
  // Saved: a new purchase bill may open (live 19-Dec-2026 run 1, QA Computer Hardware: it did not; the toast above is the
  // proof of the save). Give it a moment, do not require it.
  await app.sleep(3);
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
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Bill list (/purchase/purchasebook/bill)
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Bill"]');
  await app.sleep(5);
  // The new bill is listed (today)
  await app.waitText('{ctx.pinv}');
  // Row: Invoice No., QA_Supplier, amount 80.000 = bill value
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"{ctx.pinv}")][contains(.,"QA_Supplier")][contains(.,"80.000")]');
  await app.screenshot('TC_PUR_068_list');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // New Purchase Bill: supplier list shows balances
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Supplier balance (payable, Cr) rose by the bill value 80
  // live 19-Dec-2026 (run 2): {ctx.bal+80} rendered with commas ('363,440.000 Cr') while the check strips the cell's commas
  // ('3,63,440.000 Cr' -> '363440.000 Cr'), so it could never match. Compute the expected value without commas, same decimals.
  const m = (balBefore || '').replace(/,/g, '').match(/([\d.]+)\s*(Cr|Dr)?/);
  const dec = m && m[1].includes('.') ? m[1].split('.')[1].length : 2;
  const balAfter = m ? `${(parseFloat(m[1]) + 80).toFixed(dec)} ${m[2] || 'Cr'}` : 'balance not read';
  await app.assertVisible(`xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id][normalize-space()="QA_Supplier"]]//div[@col-id="0"][contains(translate(.,",",""),"${balAfter}")]`, { note: 'Supplier balance (payable, Cr) rose by the bill value 80' });
  await app.screenshot('TC_PUR_068');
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
});
