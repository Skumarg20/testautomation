// TC_CHEM_202: Patient mobile typed in the sale header suggests matching central patients   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (only when missing, kept as QA data): patients QA_PAT_A (mobile 9000000011) and
// QA_PAT_B (mobile 9000000012) with an address, in Master > Patient (/chemist/patient, Create Patient #txtMobileNo /
// #txtName as in masters/TC_CHEM_083, run live 11-Dec-2026). The address box of Create Patient was never recorded
// (TODO live: '#txtAddress' is assumed and filled only when it is there).
// The patients' mobile and address are READ from the patient list before the bill, so the checks use the data as it is.
// QUESTION: when an older QA_PAT_A / QA_PAT_B has another mobile (not 90000000..), the sheet's typed prefix 90000000
// cannot find it; the test then fails at the check of step 1 below (data, not app).
// Data notes: 'Patient Mob./ID' = [formcontrolname="patientMobileNo"]; the suggestion drop-down was never recorded: its
// rows are found by the patient names shown under the box. TODO live.
// Not destructive: nothing is saved (Esc + Yes).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as id from '../../lib/invoiceDesign';

const CO = 'QA Chemist';
const PATIENTS = [{ name: 'QA_PAT_A', mobile: '9000000011', address: 'QA Street 11' }, { name: 'QA_PAT_B', mobile: '9000000012', address: 'QA Street 12' }];
const TYPED = '90000000';

/** Patient list row of `name` -> its text (mobile and address are in it); created first when missing. */
async function ensurePatient(app: App, p: { name: string; mobile: string; address: string }): Promise<string> {
  if (app.failed) return '';
  const row = `xpath=(//div[@role="row"][@row-index][contains(normalize-space(.),"${p.name}")])[1]`;
  const open = async () => {
    await app.goto('/chemist/patient');
    await app.sleep(4);
    await app.fill('#SearchBox', p.name, { note: `Search ${p.name}` });
    await app.sleep(4);
  };
  await open();
  if (!(await app.page.locator(row).count())) {
    await app.note(`TEST DATA: patient ${p.name} is missing: creating it (mobile ${p.mobile})`);
    await app.press('F2');
    await app.waitText('Create Patient');
    await app.sleep(2);
    await app.fill('#txtMobileNo', p.mobile, { insideModal: true, note: `Mobile ${p.mobile}` });
    await app.fill('#txtName', p.name, { insideModal: true, note: `Name ${p.name}` });
    await app.fill('#txtAddress', p.address, { insideModal: true, optional: true, note: `Address ${p.address} (TODO live)` });
    await app.press('F10', { note: 'Save the patient' });
    await app.sleep(4);
    await app.press('Escape', { optional: true, ifText: 'Create Patient' });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await open();
  }
  const text = (await app.page.locator(row).innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
  await app.note(`Patient list row of ${p.name}: ${text}`);
  return text;
}

test('Patient mobile typed in the sale header suggests matching central patients → QA Chemist → new Sale Bill → Patient Mob./ID: type 90000000 → QA_PAT_A and QA_PAT_B suggested → pick QA_PAT_A → Patient Name = QA_PAT_A, Address = its address',
  { tag: ['@TC_CHEM_202', '@p2', '@sales', '@patient'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_202', createsData: false });
  const rows: string[] = [];

  await app.useCompany(CO);
  for (const p of PATIENTS) rows.push(await ensurePatient(app, p));
  if (!app.failed) {
    for (const [i, p] of PATIENTS.entries()) {
      expect(rows[i], `precondition: ${p.name} has a mobile starting ${TYPED}`).toMatch(new RegExp(`\\b${TYPED}\\d*`));
    }
  }
  await os.home(app);

  try {
    await test.step('1. Open Sale > Bill and press F2 (or click Create): a new Sale Bill tab opens with Party Name = Cash Account', async () => {
      await app.openScreen('sale_bill', { note: 'Sale > Bill > Create (F2)' });
      await app.click('xpath=//input[contains(@class,"mydate")]', { note: 'Bill Date (closes Set Transaction Preferences)' });
      await app.press('Enter');
      await app.sleep(2);
      await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account', { note: 'Party Name = Cash Account' });
    });

    await test.step("2. Click in 'Patient Mob./ID'", async () => {
      await app.click('[formcontrolname="patientMobileNo"]', { note: 'Patient Mob./ID' });
    });

    await test.step('3. Type 90000000 (do not press Spacebar)', async () => {
      if (app.failed) return;
      await app.page.locator('[formcontrolname="patientMobileNo"]').first().pressSequentially(TYPED, { delay: 80 });
      await app.sleep(3);
    });

    await test.step('4. Look at the suggestion drop-down', async () => {
      await app.screenshot('TC_CHEM_202_suggestions');
      for (const p of PATIENTS) {
        await app.assertVisible(`xpath=(//*[not(self::input)][contains(normalize-space(text()),"${p.name}")][not(ancestor::div[contains(@class,"ag-root")])])[1]`,
          { note: `${p.name} is suggested` });
      }
    });

    await test.step('5. Pick QA_PAT_A', async () => {
      await app.click(`xpath=(//*[not(self::input)][contains(normalize-space(text()),"${PATIENTS[0].name}")][not(ancestor::div[contains(@class,"ag-root")])])[1]`, { note: `Pick ${PATIENTS[0].name}` });
      await app.sleep(2);
    });

    await test.step('6. Read Patient Name and Address', async () => {
      await app.assertValue('[formcontrolname="PatientName"]', PATIENTS[0].name, { note: `Patient Name = ${PATIENTS[0].name}` });
      if (app.failed) return;
      const addr = (await app.page.locator('xpath=(//*[normalize-space(text())="Address"]/following::input[1] | //*[normalize-space(text())="Address"]/following::textarea[1])[1]')
        .inputValue().catch(() => '')).trim();
      await app.note(`Address box after picking ${PATIENTS[0].name}: "${addr}"`);
      expect(addr, 'Address is filled from the patient').not.toBe('');
      expect(rows[0], `Address = its address (the patient list row of ${PATIENTS[0].name} has it)`).toContain(addr);
    });
  } finally {
    await app.cleanup(async () => {
      await test.step('7. Press Esc to close the bill and answer No / Discard so nothing is saved', async () => {
        await id.leaveSaleBill(app);
        await os.home(app);
      });
    });
  }
});
