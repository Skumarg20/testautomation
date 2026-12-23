// TC_CPUR_079: Cancel a purchase bill asks for a reason and keeps it in the list as cancelled   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bill from lib/outstandingMoreSteps.purchaseBill (live 14-Dec-2026); list, Date Filter, search from
// lib/purchaseSteps.ts; 'Selected Purchase Bill' / Cancel / 'Cancel Bill' / 'Enter valid reason' / 'Confirmation' are
// the sheet's words (careportal:308174#0) - TODO live: the Cancel tab and the reason box are not recorded yet.
// Test data the script makes itself: a NEW supplier (QA_Sup_CPUR_079_<time>) and its purchase bill of 500.00
// (10 x QA_Item_Exempt at 50), Invoice No. QA079_<time>.
// Data notes: company QA GST Billing General (os.COMPANY); the admin user has the Cancel right (precondition).
// QUESTION: the sheet does not say how a cancelled purchase shows in the list (refs: UNVERIFIED); the row is expected to
// show the word 'Cancel' (Cancelled / Cancel) in its Status.
// Destructive: creates a supplier and a purchase bill and cancels the bill (a cancelled bill is kept, as the title says).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';

const CANCEL_WIN = 'xpath=(//ngb-modal-window[contains(.,"Cancel Bill") or contains(.,"Enter valid reason")])[last()]';
const REASON = `${CANCEL_WIN}//*[self::textarea or self::input[@type="text" or not(@type)]][1]`;
const SAVE = `${CANCEL_WIN}//button[contains(normalize-space(),"Save")]`;

const CANCEL_BTN = 'xpath=//button[.//*[normalize-space()="Cancel"] or normalize-space()="C Cancel" or normalize-space()="Cancel"] >> visible=true';

test('Cancel a purchase bill asks for a reason and keeps it in the list as cancelled → new supplier, purchase bill 500.00 → list, Date Filter, search → Enter → Selected Purchase Bill → Cancel → empty reason refused → reason, Save, Yes → row shows cancelled',
  { tag: ['@TC_CPUR_079', '@p2', '@purchase', '@cancel'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_079', createsData: true });
  const supplier = os.freshName('QA_Sup_CPUR_079');
  const inv = os.freshName('QA079');
  let toasts: () => Promise<string> = async () => '';

  // Precondition: a saved purchase bill
  await app.useCompany(os.COMPANY);
  await omore.purchaseBill(app, supplier, inv, 500);

  await test.step('1. Open Purchase > Bill (the Purchase Bill List)', async () => {
    await pur.purchaseBillList(app);
  });

  await test.step("2-3. Use the Date Filter so the test bill's date is included and click Apply; type the bill's Invoice No. in the search box to find the row", async () => {
    await pur.findBill(app, inv);
  });

  await test.step("4. Press Enter on the bill to open 'Selected Purchase Bill'", async () => {
    await app.click(`xpath=${pur.listRow(inv, 'partyBillNo')}//div[@col-id="tmp_LedgerName"]`, { note: `Focus row ${inv}` });
    await app.press('Enter', { note: 'Enter on the bill' });
    // live 19-Dec-2026 (run 1, fail_step_113): Enter opens the bill in view mode (buttons F3 Modify / Print / Delete / View /
    // C Cancel / Bill Details / Email) - that is the sheet's 'Selected Purchase Bill'; this build shows no such title.
    await app.assertVisible(CANCEL_BTN, { note: "the selected bill's Cancel button" });
  });

  await test.step('5. Click the Cancel tab', async () => {
    await app.click(CANCEL_BTN, { note: 'Cancel (C)' });
    // live 21-Dec-2026 (run 2, fail_step_115): QA_Item_Exempt's stock is low after other cases' returns, so Cancel first
    // says 'Alert! QA_Item_Exempt Batch: ... Stock going in negative!' (OK only). Note it, OK it, then the reason window.
    await app.sleep(1.5);
    const alertTxt = ((await app.page.locator('ngb-modal-window:visible').last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
    if (/Stock going in negative/i.test(alertTxt)) {
      await app.note(`Alert before the reason window: ${alertTxt.slice(0, 160)}`);
      await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok"]', { insideModal: true, note: 'Alert: OK' });
      await app.sleep(1.5);
    }
    await app.waitText('Enter valid reason');
  });

  await test.step("6. In 'Cancel Bill', leave 'Enter valid reason' empty and click Save", async () => {
    toasts = os.watchToasts(app);
    await app.click(SAVE, { insideModal: true, note: 'Save with an empty reason' });
    await app.sleep(2);
    const said = `${await toasts()} ${await omore.windowsText(app)}`;
    await app.note(`Empty reason said: ${said.replace(/\s+/g, ' ').slice(0, 200)}`);
    // expected 1: an empty reason is not accepted - no Confirmation, the reason window stays open
    expect(said, 'no cancel confirmation for an empty reason').not.toMatch(/Confirmation|cancelled successfully/i);
    await app.assertVisible(REASON, { note: "'Enter valid reason' is still asked" });
  });

  await test.step("7. Type 'QA test cancel' in 'Enter valid reason' and click Save", async () => {
    await app.fill(REASON, 'QA test cancel', { insideModal: true, note: 'Reason: QA test cancel' });
    await app.click(SAVE, { insideModal: true, note: 'Save' });
    await app.waitText('Confirmation');
  });

  await test.step('8. Click Yes on the Confirmation window', async () => {
    toasts = os.watchToasts(app);
    await app.click('xpath=(//ngb-modal-window[contains(.,"Confirmation")])[last()]//button[@id="btnYes" or normalize-space()="Yes"]', { insideModal: true, note: 'Yes' });
    for (let t = 0; t < 20 && !(await toasts()); t++) await app.sleep(0.5);
    await app.note(`Cancel said: ${await toasts()}`);
    expect(await toasts(), 'the cancel is not refused').not.toMatch(/can'?t|cannot|not allowed/i);
  });

  await test.step("9. Look at the bill's Status in the list", async () => {
    await pur.findBill(app, inv);                    // expected 2: still in the list
    const rowText = (await app.page.locator(pur.billRow(inv)).first().innerText()).replace(/\s+/g, ' ');
    await app.note(`Row of ${inv}: ${rowText}`);
    await app.screenshot('TC_CPUR_079');
    expect(rowText, 'the bill shows as cancelled in the list').toMatch(/cancel/i);
  });

  await os.home(app);
});
