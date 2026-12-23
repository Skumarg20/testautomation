// TC_COMP_008: Ledgers, vouchers and settings (Control Room) of A not visible in B   (P2)
// Source: test-cases/library/company.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens and selectors: ledger create as accounting/DATA_ACC_contra_ledgers (Alt+L "Ledger Master", F2 "Create Party",
// #txtlegername, Station Others, Mobile, F10 "Record Saved Successfully"); ledger row delete as masters/TC_MSTR_107
// (Griddeletetbtn); receipt as lib/outstandingSteps (Alt+R "Receipt Voucher", Cash Account, ledger line, F10
// "Receipt Voucher Saved Successfully", Receipt Voucher List, delete by party); Profile > Switch as company-switch.md.
// Test data the script makes itself in company A: ledger QA_MT_Ledger_008_<time> (Sundry Debtors) and one Receipt of
// 1.00 from it (the sheet's "e.g. QA_Party_Debtor": the new ledger is used, so no older data is needed); both are
// deleted at the end. The voucher is found by its party (the new ledger name is unique to this run).
// Setting that differs between A and B (sheet: "not confirmed"): 'Discount parameter wise' - QA Garment Yes,
// QA Billing General No (backend/knowledge/control_room.yaml, field 4339, garment default). Read only (assertSetting).
// Companies: A = QA Garment (writes, deleted at the end), B = QA Billing General (read only).
// Destructive: creates and deletes one ledger and one receipt in company A only.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as qa from '../../lib/qaCompany';

const A = 'QA Garment';
const B = 'QA Billing General';
const SETTING = 'Discount parameter wise';
const MODAL = 'ngb-modal-window';
const ROW = (n: string) => `xpath=//div[@role="row"]//div[@col-id="compname"][normalize-space()="${n}"]`;
const LEDGER_CELL = (n: string) => `xpath=//div[@role="row"]//div[@col-id][normalize-space()="${n}"]`;
const ROW_BTN = (n: string, id: string) => `xpath=(//div[@role="row"][@row-index=(//div[@role="row"][.//div[@col-id][normalize-space()="${n}"]]/@row-index)]//button[starts-with(@id,"${id}")])[1]`;
const RECEIPT_ROW = (n: string) => `//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="${n}"]]`;

/** Profile icon > Switch > type the name > double-click the row > Dashboard. */
async function profileSwitch(app: App, name: string): Promise<void> {
  const page = app.page;
  await os.home(app);
  await app.click('#dropdownMenuButton', { note: 'Profile icon' });
  await app.click('#switchOnly', { note: 'Switch' });
  await page.waitForURL(/\/user-company/, { timeout: 60000 });
  await app.waitText('Organisation List');
  await page.locator('[role=row] [col-id="compname"]').nth(1).waitFor({ timeout: 60000 });
  const box = page.locator('#SearchBox, input[placeholder^="Search here"]').first();
  await box.click();
  await box.pressSequentially(name, { delay: 60 });
  await page.locator(ROW(name).slice(6)).first().waitFor({ state: 'visible', timeout: 15000 });
  await app.dblclick(ROW(name), { note: `Open ${name}` });
  await page.waitForURL(/\/dashboard/, { timeout: 120000 });
  await expect.poll(() => qa.current(page), { message: `header shows ${name}`, timeout: 30000 }).toBe(name);
}

/** Ledger Master list (Alt+L), search `text`; true when a row shows exactly `name`. */
async function ledgerListed(app: App, text: string, name: string): Promise<boolean> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Master > Accounts Master > Ledger (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.fill('input#SearchBox', text, { note: `Search ${text}` });
  await app.sleep(3);
  return (await app.page.locator(LEDGER_CELL(name).slice(6)).count()) > 0;
}

/** Receipt Voucher List: is there a receipt of party `name`? */
async function receiptListed(app: App, name: string): Promise<boolean> {
  await os.home(app);
  await app.openScreen('receipt', { note: 'Accounting Transactions > Receipt (list)' });
  await app.waitText('Receipt Voucher List');
  await app.sleep(3);
  return (await app.page.locator(RECEIPT_ROW(name)).count()) > 0;
}

test('Ledgers, vouchers and settings (Control Room) of A not visible in B → QA Garment: new ledger + Receipt 1.00 → switch to QA Billing General → ledger and receipt not listed, B keeps its own Control Room value → deleted in A',
  { tag: ['@TC_COMP_008', '@p2', '@company', '@multi-company'] }, async ({ app }) => {
  app.meta({ id: 'TC_COMP_008', createsData: true });
  const page = app.page;
  const start = await qa.current(page);
  const ledger = os.freshName('QA_MT_Ledger_008');
  let ledgerMade = false;
  let receiptMade = false;

  try {
    await test.step('1. Open company A (QA Garment)', async () => {
      await app.useCompany(A);
      expect(await qa.current(page)).toBe(A);
    });

    await test.step('2. Open Master > Accounts Master > Ledger, press F2 / Create, enter Name "QA-MT-<ddmmhhmm>-Ledger", Group Sundry Debtors, press F10 / End to save', async () => {
      await os.home(app);
      await app.press('Alt+l', { note: 'Ledger Master (Alt+L)' });
      await app.waitText('Ledger Master');
      await app.sleep(3);
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Party');
      await app.sleep(2);
      await app.fill('#txtlegername', ledger, { note: `Name ${ledger}` });
      await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Group Sundry Debtors' });
      if (await page.locator('#ddlstation').isVisible().catch(() => false)) {
        await app.click('#ddlstation');
        await app.press('O');
        await app.press('t');
        await app.sleep(1.5);
        await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]', { note: 'Station Others' });
      }
      if (await page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', '{{mobile}}', { note: 'Mobile (mandatory)' });
      await app.press('F10', { note: 'Save (F10)' });
      await app.waitText('Record Saved Successfully');
      ledgerMade = true;
      await app.sleep(2);
      await os.home(app);
      expect(await ledgerListed(app, ledger, ledger), 'the new ledger is listed in company A (positive control)').toBe(true);
    });

    await test.step('3. Create one voucher in company A (e.g. a Receipt from QA_Party_Debtor for 1.00), save with F10 / End and note its voucher number', async () => {
      await os.home(app);
      await app.press('Alt+r', { note: 'New Receipt (Alt+R)' });
      await app.waitText('Receipt Voucher');
      await app.sleep(4);
      await app.press('Enter', { note: 'Receipt Mode: Cash Account' });
      await app.sleep(1.5);
      await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open the ledger list' });
      await app.waitText('Ledger Master');
      await app.sleep(1);
      await app.fill(`xpath=//${MODAL}//input[@id="SearchBox"]`, ledger, { insideModal: true });
      await app.sleep(2.5);
      await app.click(`xpath=//${MODAL}//div[@role="gridcell"][normalize-space()="${ledger}"]`, { insideModal: true, note: `Party ${ledger}` });
      await app.press('Enter');
      await app.sleep(3);
      await app.press('Control+A', { target: '#txt-drAmount-0' });
      await app.press('1', { target: '#txt-drAmount-0', note: 'Amount 1.00' });
      await app.press('Enter', { target: '#txt-drAmount-0' });
      await app.sleep(2);
      await app.press('Enter', { target: '#txt-crAmount-0', note: 'Short amount 0' });
      await app.sleep(3);
      // a Bill-By-Bill ledger opens the Bill Adjustment window (nothing to adjust: the 1.00 stays as advance)
      if (await os.seen(app, 'Bill Adjustment')) await os.adjSave(app);
      await os.saveReceipt(app);
      receiptMade = true;
      expect(await receiptListed(app, ledger), 'the receipt is in company A\'s Receipt Voucher List').toBe(true);
      // QUESTION: the voucher number is not read (no proven locator); the voucher is identified by its unique party.
    });

    await test.step('4. Open Control Room in company A and note the value of one setting that differs from company B (do not change it)', async () => {
      await app.assertSetting(`${SETTING} = Yes`, { note: `Company A: ${SETTING} = Yes (read only)` });
    });

    await test.step('5-8. Profile icon > "Switch" > type "QA Billing General" in the Search box > double-click the row and wait for the Dashboard', async () => {
      await profileSwitch(app, B);
    });

    await test.step('9. Open Master > Accounts Master > Ledger and search "QA-MT-"', async () => {
      const listed = await ledgerListed(app, 'QA_MT_Ledger_008', ledger);
      await app.screenshot('TC_COMP_008_ledger_B');
      expect(listed, "the ledger created in A is not listed in company B's ledger list").toBe(false);
    });

    await test.step('10. Open the voucher list of the same type and look for the voucher number noted in step 3', async () => {
      const listed = await receiptListed(app, ledger);
      await app.screenshot('TC_COMP_008_receipt_B');
      expect(listed, "the voucher of company A is not in company B's voucher list").toBe(false);
    });

    await test.step('11. Open Control Room and read the same setting', async () => {
      await app.assertSetting(`${SETTING} = No`, { note: `Company B: its own ${SETTING} = No, not company A's Yes` });
    });

    await test.step('12. Switch back to company A, delete the voucher and the ledger, then switch back to the company you started in', async () => {
      await profileSwitch(app, A);
      expect(await receiptListed(app, ledger), 'after the switch back the receipt is still in A').toBe(true);
      expect(await ledgerListed(app, ledger, ledger), 'after the switch back the ledger is still in A').toBe(true);
      await os.deleteReceipt(app, ledger);
      receiptMade = false;
      expect(await receiptListed(app, ledger), 'the receipt is deleted').toBe(false);
      await ledgerListed(app, ledger, ledger);
      await app.click(ROW_BTN(ledger, 'Griddeletetbtn'), { note: `Delete ${ledger}` });
      await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, note: 'Yes' });
      await app.sleep(3);
      ledgerMade = false;
      expect(await ledgerListed(app, ledger, ledger), 'the ledger is deleted').toBe(false);
      await os.home(app);
      if (start && start !== A) await qa.switchCompany(page, start);
    });
  } finally {
    await app.cleanup(async () => {
      if (receiptMade || ledgerMade) await app.useCompany(A, { noBaseline: true });
      if (receiptMade) await os.deleteReceipt(app, ledger);
      if (ledgerMade) {
        await ledgerListed(app, ledger, ledger);
        await app.click(ROW_BTN(ledger, 'Griddeletetbtn'), { optional: true, note: `Clean-up: delete ${ledger}` });
        await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true });
        await app.sleep(3);
      }
      await os.home(app);
      if (start && (await qa.current(page)) !== start) await qa.switchCompany(page, start);
    });
  }
});
