// TC_CPUR_013: Operator role without back-date power cannot save a back-dated purchase even with the setting Yes
// Source: Downloads/Ten Points Test Cases (2).xlsx, sheet "14-12-2026" (reviewed; Validated Manual Test Steps applied). Verdict: Review - usable
// Old source YAML: test-cases/trades/common_purchase_stock.yaml (manual case; no converted spec existed - written new 14-Dec-2026)
// Module: purchase   Priority: p2   Trade: all
// Preconditions (sheet):
//   1. Company QA Billing General (any QA trade company works the same way)
//   2. Supplier QA_Supplier_Reg (registered, same state) and item QA_Item_GST12 (GST 12%)
//   3. Control Room 'Purchase BackDate BIlling' = Yes (setting 4201)
//   4. A role whose user power 54 'Back Date Billing Allowed?' does NOT allow purchase back-dating, and a test operator
//      user in that role (no password written here)
//   5. Super admin login available for the comparison
//   6. DESTRUCTIVE: the super admin's bill is deleted afterwards
// Expected (sheet):
//   1. Operator: alert 'Back Date Billing Not Allowed' (on the date or at save); the bill is not saved
//   2. Super admin: the back-dated bill saves with 'Purchase Bill saved successfully!' and shows yesterday's date in the list
// DATA THE SCRIPT CANNOT MAKE (precondition 4): the operator user and its role. Give its login in the environment
//   (.env, never in the repository):  MARGBOOKS_OPERATOR_USER=<login>  MARGBOOKS_OPERATOR_PASS=<password or PIN>.
//   Without them the test is skipped with that message. The normal test login (MARGBOOKS_USER) is the super admin.
// How the user switch works: the shared session is signed out (cookies cleared) and signed in as the operator with the
//   same login flow (lib/auth.ts login); the clean-up always signs in again as the test login (app.relogin) before the
//   bill is deleted and before the fixture puts CR 4201 back. The Control Room change is made as the admin first.
// Invoice Nos. QA-CPUR-013-<run> / QA-CPUR-013A-<run> (sheet: QA-CPUR-013 / QA-CPUR-013A; unique per run so a re-run
//   is not refused as a duplicate).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import { settings } from '../../lib/config';
import { login } from '../../lib/auth';
import * as pur from '../../lib/purchaseSteps';

const OP_USER = process.env.MARGBOOKS_OPERATOR_USER || '';
const OP_PASS = process.env.MARGBOOKS_OPERATOR_PASS || '';
const COMPANY = 'QA Billing General';

/** Sign out the shared session and sign in as `user` (the test login's values are put back right after). */
async function signInAs(app: App, user: string, secret: string): Promise<void> {
  if (app.failed) return;
  const keep = { USER: settings.USER, PASSWORD: settings.PASSWORD, PIN: settings.PIN };
  try {
    settings.USER = user;
    settings.PASSWORD = secret;
    settings.PIN = '';
    await app.note(`Log out; log in as the operator user (${user.slice(0, 3)}***)`);
    await app.page.context().clearCookies();
    await login(app.page);
  } catch (e) {
    // the operator could not sign in: back to the test login before the failure is raised
    Object.assign(settings, keep);
    await app.page.context().clearCookies();
    await login(app.page).catch(() => undefined);
    throw e;
  } finally {
    Object.assign(settings, keep);
  }
}

/** Steps 2-7 of the sheet: one back-dated purchase bill (Entry Date = yesterday) up to F10 / End. */
async function backDatedBill(app: App, inv: string): Promise<void> {
  // Step 2: Purchase > Bill -> Create (F2): new bill with 'Select Party'
  await pur.newPurchaseBill(app);
  // Step 3: QA_Supplier_Reg, Enter; Start Manual Entry; pending order / challan window closed with Esc
  await pur.pickPartyOr(app, 'QA_Supplier_Reg', 'QA_Supplier');
  // Step 4: Invoice No., Enter; Enter keeps Invoice Date = today
  await pur.billHeader(app, inv);
  // Step 5: Entry Date = yesterday, Enter
  await app.click('input[id^="txtbillDate"]', { note: 'Entry Date' });
  await app.press('Control+a', { target: 'input[id^="txtbillDate"]' });
  await app.fill('input[id^="txtbillDate"]', '{today-1}', { note: 'Entry Date = yesterday' });
  await app.press('Enter', { target: 'input[id^="txtbillDate"]' });
  await app.sleep(2);
  await app.click('#btnOk', { optional: true, insideModal: true, ifText: 'Back Date', note: 'Back-date alert: OK (when it shows on the date)' });
  // Step 6: QA_Item_GST12 Qty 10, Free 0, Rate 100; Batch Details: M.R.P. 150 when it opens
  // TODO live: when the operator gets the alert on the date the cursor may stay in Entry Date; the line is then typed
  //   after the date was put back to today by the app - the bill must still not save with yesterday's date
  await pur.itemLine(app, 0, 'QA_Item_GST12', 10, 0, 100);
}

test('Operator without back-date power cannot save a back-dated purchase → QA Billing General → Purchase BackDate BIlling = Yes → log in as the operator → Purchase > Bill → Create (F2) → QA_Supplier_Reg → Invoice No. QA-CPUR-013 → Entry Date yesterday → QA_Item_GST12 Qty 10, Free 0, Rate 100 → F10 / End → "Back Date Billing Not Allowed", not saved → log in as super admin → same bill QA-CPUR-013A → "Purchase Bill saved successfully!" → listed with yesterday\'s date', { tag: ['@TC_CPUR_013', '@p2', '@purchase'] }, async ({ app }) => {
  test.skip(!OP_USER || !OP_PASS, 'Precondition 4 of the case is missing: set MARGBOOKS_OPERATOR_USER and MARGBOOKS_OPERATOR_PASS (an operator user whose role has user power 54 "Back Date Billing Allowed?" off for purchase) in .env.');
  app.meta({ id: 'TC_CPUR_013', createsData: true });
  // Precondition 3 as the admin (Control Room; put back after the test)
  await app.useCompany(COMPANY);
  await app.setSetting('Purchase BackDate BIlling = Yes');

  // Step 1: log in as the operator user and open QA Billing General
  await signInAs(app, OP_USER, OP_PASS);
  await app.useCompany(COMPANY);
  // TODO live: confirm the operator lands in QA Billing General (useCompany may think it is already open)
  // Steps 2-6
  await backDatedBill(app, 'QA-CPUR-013-{now}');
  // Step 7: F10 / End; Save in a confirmation window
  await app.click('button[id^="btnSave"] >> visible=true', { note: 'F10 / End Save' });
  await app.sleep(2.5);
  for (let i = 0; i < 2; i++) {
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Save" or normalize-space()="SAVE"]', { optional: true, insideModal: true, unlessText: 'Back Date Billing Not Allowed', note: 'Save window: Save (when shown)' });
    await app.click('button[id^="btnSave"] >> visible=true', { optional: true, unlessText: 'Back Date Billing Not Allowed', note: 'F10 / End Save again' });
    await app.sleep(2.5);
  }
  // Step 8 / Expected 1: 'Back Date Billing Not Allowed' (on the date or at save); not saved
  await app.assertText('Back Date Billing Not Allowed', { note: 'Operator: back-date alert' });
  await app.assertNoText('Purchase Bill saved successfully!', { note: 'Operator: not saved' });
  await app.screenshot('TC_CPUR_013_operator');
  // Step 8: the bill is still open -> Esc, Yes
  await pur.leaveBill(app);
  await pur.purchaseBillList(app);
  await app.assertNotVisible(pur.billRow('QA-CPUR-013-{now}'), { note: 'Operator bill not in the list' });

  await app.cleanup(async () => {
    // Step 9: log out, log in as the super admin (the test login) - always, also after a failure
    await app.relogin();
    await app.useCompany(COMPANY);
  });

  // Step 9: the same bill as the super admin, Invoice No. QA-CPUR-013A
  await backDatedBill(app, 'QA-CPUR-013A-{now}');
  await pur.savePurchaseBill(app);
  // Expected 2: saved; listed with yesterday's date
  await app.assertText('Purchase Bill saved successfully!');
  await pur.leaveBill(app);
  // TODO live: the list shows This Week; on a Monday yesterday is last week - widen the Date Filter then.
  //   Date format in the list cell (dd-mm-yyyy vs dd/mm/yyyy) to confirm.
  await pur.findBill(app, 'QA-CPUR-013A-{now}');
  await app.assertVisible(`${pur.billRow('QA-CPUR-013A-{now}')}[contains(.,"{today-1}")]`, { note: "Listed with yesterday's date" });
  await app.screenshot('TC_CPUR_013');

  await app.cleanup(async () => {
    // DESTRUCTIVE precondition 6: delete the super admin's bill (and the operator's, if it was saved by mistake)
    await pur.deleteBill(app, 'QA-CPUR-013A-{now}');
    await pur.deleteBill(app, 'QA-CPUR-013-{now}');
  });
  if (!app.failed) expect(settings.USER, 'back on the test login').not.toBe(OP_USER);
});
