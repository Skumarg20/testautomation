// TC_CACC_123: Advance payment in double entry with Reference Type Advance
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: accounting   Priority: p1   Category: CORE
// Tags: trade:all, accounting, outstanding, hand-written, not-run-yet
// Preconditions:
//   - Data: QA_ supplier (Bill By Bill)
//   - Manual steps: Payment (+) -> Double Entry -> Account = supplier, Debit 3000 -> Reference Type Advance -> Save -> Cash -> Narration -> Save
//   - KB: careportal:308705
//   - "usable against the next purchase" is not checked: the purchase-side advance pick is not recorded in any spec
// Expected:
//   - Voucher saves; supplier shows an unadjusted advance of 3000 Dr usable against the next purchase
// Sources: TC_CACC_211 (Single / Double radio), TC_CACC_130 (payment double entry lines, save, list columns tmp_ledgername / tmp_amount), TC_CACC_124 (#drpRefType = Advance, Proceed), TC_CACC_157 (QA_Supplier_Reg opens Bill Adjustment in payment); careportal:308705
import { test, expect } from '../../lib/fixtures';

test('Advance payment in double entry → QA GST Billing General, Is double entry required = Yes → Payment (+) → Double Entry → Dr QA_Supplier_Reg 3,000 → Bill Adjustment Reference Type Advance → F10 → Cr Cash → save → Payment list shows QA_Supplier_Reg 3,000.00', { tag: ['@TC_CACC_123', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_123', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.ensureSetting('Is double entry required = Yes');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Side menu: Purchase (folds other groups)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Accounting Trans.
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  // Accounting Trans. > Payment
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Payment"]');
  await app.waitText('Payment Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Payment Voucher');
  await app.sleep(2);
  // Double Entry radio
  await app.clickText('Double Entry', { optional: true });
  await app.sleep(1.5);
  await app.assertVisible('[formcontrolname="voucherNo"]');
  await app.click('input[id^="txtEntryDate"]');
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  // Account list for line 1 (Dr)
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Supplier_Reg', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true, note: 'Pick QA_Supplier_Reg' });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]');
  await app.press('Control+a', { target: '#txt-drAmount-0' });
  await app.fill('#txt-drAmount-0', '3000');
  await app.assertValue('#txt-drAmount-0', '3000');
  // Debit 3000
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Reference Type = Advance
  await app.select('#drpRefType', 'Advance');
  await app.screenshot('TC_CACC_123_advance');
  // Save the adjustment
  await app.press('F10');
  await app.sleep(2);
  await app.clickText('Proceed', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Enter');
  // Account list for line 2 (Cr): Cash. Live 23-Dec-2026 (QA GST Billing General) the app can fill line 2 itself with
  // Cr Cash Account 3000 and open no list: then that line is kept (it is the Cash line the case means)
  let cashAuto = false;
  for (let t = 0; t < 60; t++) {
    if (await app.page.locator('xpath=//div[@row-index="1"]//div[@col-id][normalize-space()="Cash Account"]').count()) { cashAuto = true; break; }
    if (await app.page.getByText('Ledger Master').filter({ visible: true }).count().catch(() => false)) break;
    await app.page.waitForTimeout(500);
  }
  if (cashAuto) {
    await app.note('Line 2 was filled by the app: Cr Cash Account (no account list opened)');
    await app.press('Enter', { note: 'Keep the credit of the Cash line' });
    await app.sleep(2);
  } else {
    await app.waitText('Ledger Master');
    await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Cash', { insideModal: true });
    await app.sleep(2.5);
    await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="Cash"]', { insideModal: true });
    await app.press('Enter');
    await app.sleep(2.5);
  }
  // Line 2 Cr 3,000.00
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="crAmount" and contains(.,"3,000.00")]');
  // Save
  await app.press('F10');
  await app.waitText('Format');
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  await app.press('Escape', { optional: true });
  await app.click('role=button:Close', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Side menu: Purchase (folds other groups)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Accounting Trans.
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  // Accounting Trans. > Payment
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Payment"]');
  await app.waitText('Payment Voucher List');
  await app.sleep(3);
  // The advance payment is saved. The list writes the amount without a thousands comma ("3000.00": pool6 run on
  // 24-Dec-2026 showed the row QA_Supplier_Reg 3000.00 and the old check for "3,000.00" missed it): either form is the same 3,000
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier_Reg"]][.//div[@col-id="tmp_amount" and (contains(.,"3,000.00") or normalize-space(.)="3000.00")]]');
  await app.screenshot('TC_CACC_123');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
