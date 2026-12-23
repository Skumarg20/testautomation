// TC_CACC_134: Bill-time payment above the bill amount shows 'Please Enter less then Bill amount'   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run). Built on the proven sale
// bill steps (lib/outstandingSteps.ts) and the Mode Of Payment window steps of lib/outstandingMoreSteps.ts (mopOpen /
// mopCash: FE_OS_020 passed live with the same window).
// Company: QA GST Billing General (os.COMPANY: where those steps ran; the sheet says QA Billing General).
// Control Room 'Mode of Payment required in Sale' (select#ddl3083) is set to Yes (QA value Yes); the fixture puts it back.
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_CACC_134_<time>) for QA_Party_Debtor;
// the item is QA_Item_Exempt (0% GST, rate 50, found live) so the Bill Amount is exactly 10 x 50 = 500 (QA_Item_GST12
// would add GST).
// Destructive: changes a setting (put back) and creates a party; the bill is NOT saved (left with Esc).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

test('Bill-time payment above the bill amount shows \'Please Enter less then Bill amount\'',
  { tag: ['@TC_CACC_134', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_134', createsData: true });
  const party = os.freshName('QA_Party_CACC_134');
  let said = '';

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany(os.COMPANY);
    await app.setSetting('Mode of Payment required in Sale = Yes');
  });

  await test.step(`2. Open Sale > Bill, Party ${party}`, async () => {
    await os.newSaleBill(app);
    await os.createParty(app, party);
    await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  });

  await test.step('3. Load the item with qty / rate so the Bill Amount is 500', async () => {
    await os.itemLine(app, 500);   // checks Invoice Value 500.00
  });

  await test.step("4. Press F10 / End: the 'Mode Of Payment' window opens", async () => {
    await om.mopOpen(app);
  });

  await test.step('5. In the Cash Account amount cell type 600 and press Enter / SAVE', async () => {
    const toasts = os.watchToasts(app);
    await om.mopCash(app, 600);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, optional: true, unlessText: 'less then Bill amount', note: 'SAVE in Mode Of Payment' });
    for (let t = 0; t < 12 && !/less then/i.test(await toasts()); t++) await app.sleep(0.5);
    said = `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ');
    await app.note(`Cash 600 on a 500 bill: ${said}`);
    await app.screenshot('TC_CACC_134_600');
    expect(said, "message 'Please Enter less then Bill amount'").toMatch(/Please Enter less then Bill amount/i);
    expect(said, 'the bill is not saved').not.toMatch(/Sale Bill Saved Successfully/i);
    await app.click('ngb-modal-window #btnYes >> visible=true', { optional: true, insideModal: true, ifText: 'less then Bill amount', note: 'OK on the message' });
    expect(await app.page.locator('.modal.show #txt-amount-0').count(), 'the Mode Of Payment window stays open').toBeGreaterThan(0);
  });

  await os.home(app);   // Esc; 'Transaction data will be loss' Yes: nothing saved
});
