// TC_CHEM_011: Ledger save blocked when the DL expiry date is invalid   (P2; QA Pharma Distribution)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run); its selectors are kept (Alt+L 'Ledger Master', F2 'Create
// Party', #txtlegername, #ddlstation 'Oth' + 'Others', #txtMobile, row Griddeletetbtn + 'Are you sure you want to delete').
// The DL boxes: heading 'DL. No.' + the input after it; expiry #txtDLExpiryDate (sheet ref, newmarg e2e TC-0426).
// Test data the script makes itself: ledger QA_DL_PARTY_<ddHHmmss> (the sheet allows QA_DL_PARTY_<date>), mobile = a
// generated test number ({{mobile}}); with the setting No it is saved, then deleted at the end.
// Setting: 'D.L. No. Required?' = Yes is made sure first; step 9 sets No (journaled: the fixture puts Yes back).
// QUESTION: whether the date box accepts typing 31/02/2027 or corrects it is UNVERIFIED (sheet ref 3): the step logs what
// the box holds after typing; the expected alert is asserted as the sheet says.
// Destructive: saves one ledger (deleted at the end) and changes a Control Room setting (put back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';

const SEARCH = 'input[placeholder="Search here.."]';
const DL_NO = 'xpath=//label[contains(normalize-space(),"DL. No.")]/following::input[1]';
const DL_EXP = '#txtDLExpiryDate';
const ledgerRow = (name: string) => `//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${name}"]]`;

/** Steps 1-2: Alt+L, F2 (Create Party); Name, Group Sundry Debtors, Station Others, Mobile. */
async function newParty(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2', { note: 'Create Party' });
  await app.waitText('Create Party');
  await app.sleep(3);
  await app.fill('#txtlegername', name, { note: `Name ${name}` });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Group Sundry Debtors' });
  await app.click('#ddlstation');
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { note: 'Station Others' });
  await app.fill('#txtMobile', '{{mobile}}', { note: 'Mobile: a 10-digit test number' });
}

async function listed(app: App, name: string): Promise<number> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill(SEARCH, name, { note: `Search ${name}` });
  await app.sleep(3);
  return app.page.locator(`xpath=${ledgerRow(name)}`).count();
}

const messages = async (app: App, mark: number) => `${(await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '')).join(' | ')} | ${
  await app.page.evaluate(() => [...document.querySelectorAll('ngb-modal-window, .modal.show, .swal2-popup')]
    .filter((e) => (e as HTMLElement).getClientRects().length).map((e) => ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ')).join(' | ')).catch(() => '')}`;

test('Ledger save blocked when the DL expiry date is invalid',
  { tag: ['@TC_CHEM_011', '@p2', '@masters', '@drug-licence'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_011', createsData: true });
  const party = os.freshName('QA_DL_PARTY');
  let saved = false;
  let mark = 0;

  try {
    await test.step('1-2. Press Alt+L (Ledger list) and F2 (Create Party); Name: QA_DL_PARTY; Group: Sundry Debtors; Station: Others; Mobile: any 10-digit test number', async () => {
      await app.useCompany('QA Pharma Distribution');
      await app.ensureSetting('D.L. No. Required? = Yes');
      await newParty(app, party);
    });

    await test.step('3. Open the Licence Info tab', async () => {
      await app.click('xpath=//a[normalize-space()="Licence Info"]', { note: 'Licence Info' });
      await app.sleep(1.5);
    });

    await test.step('4. DL. No.: QA-20B-0001', async () => {
      await app.fill(DL_NO, 'QA-20B-0001', { note: 'DL. No.' });
    });

    await test.step('5. Exp. Date: type 31/02/2027', async () => {
      await app.click(DL_EXP);
      await app.press('Control+a', { target: DL_EXP });
      for (const k of '31/02/2027') await app.press(k, { target: DL_EXP, note: 'Exp. Date 31/02/2027' });
      await app.note(`the Exp. Date box holds ${JSON.stringify(await app.page.locator(DL_EXP).first().inputValue().catch(() => '?'))}`);
    });

    await test.step('6. Press F10 (Save)', async () => {
      mark = (await getToasts(app.page)).length;
      await app.press('F10', { note: 'Save' });
      await app.sleep(3);
    });

    await test.step('7. Read the alert and close it', async () => {
      const said = await messages(app, mark);
      await app.note(`after F10: ${said}`);
      await app.screenshot('TC_CHEM_011_alert');
      if (!app.failed) {
        expect(said, "alert 'Invalid DL Expiry date'").toMatch(/Invalid DL Expiry date/i);
        expect(said, 'the ledger is not saved').not.toMatch(/Record Saved Successfully/i);
      }
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk" or @id="btnYes"]',
        { insideModal: true, optional: true, note: 'Close the alert' });
      await app.sleep(1);
    });

    await test.step('8. Press Esc and leave without saving', async () => {
      await app.press('Escape', { note: 'Close the form' });
      await app.sleep(1.5);
      await app.click('#btnYes', { optional: true, insideModal: true, note: 'Leave without saving: Yes' });
      await app.sleep(2);
      const n = await listed(app, party);
      if (!app.failed) expect(n, 'the ledger is not in the ledger list').toBe(0);
    });

    await test.step("9. Set 'D.L. No. Required?' = No in Control Room and repeat steps 1-2 and 6", async () => {
      await os.home(app);
      await app.setSetting('D.L. No. Required? = No');
      await newParty(app, party);
      mark = (await getToasts(app.page)).length;
      await app.press('F10', { note: 'Save' });
      await app.waitText('Record Saved Successfully', { note: "With No the ledger saves: 'Record Saved Successfully'" });
      saved = true;
      await app.sleep(2);
      await app.press('Escape', { note: 'Close the form' });
      await app.sleep(1.5);
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(2);
      const n = await listed(app, party);
      if (!app.failed) expect(n, 'the ledger is in the ledger list').toBe(1);
      await app.screenshot('TC_CHEM_011');
    });
  } finally {
    await app.cleanup(async () => {
      if (saved) {
        await listed(app, party);
        await app.click(`xpath=${ledgerRow(party)}//div[@col-id="LedgerName"]`, { note: `Select ${party}` });
        await app.click(`xpath=${ledgerRow(party)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${party}` });
        await app.waitText('Are you sure you want to delete');
        await app.click('#btnYes', { insideModal: true });
        await app.sleep(3);
      }
      await os.home(app);
    });
  }
});
