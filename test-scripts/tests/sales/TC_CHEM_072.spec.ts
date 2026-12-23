// TC_CHEM_072: Centerilized Patient = Yes: a patient made in one Chemist company is available in the other   (P3)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Test data the script makes itself (fresh names each run): a patient QA_Pat_C072_<time> with a new 10-digit mobile (the
// sheet's QA_PAT_CENTRAL / 9000000005: fixed values exist after the first run, so they are made fresh), created in the
// Patient master of QA Chemist.
// Data note: the second Chemist company of the same user is QA GST Chemist (QA baseline: Centerilized Patient = Yes,
// 'Ask Party in Retail Billing' = Ask, so the sale bill opens 'Select Party' where Cash is taken).
// Expected (sheet): the patient created in the first company is listed / selectable in the second company.
// Settings: 'Centerilized Patient' = Yes in both companies (baseline Yes; checked, not changed).
// Screens: Master > Other Master > Patient is the route /chemist/patient; F2 on the list opens the add-patient window
// (Mobile No., Name, Save -> 'Record Saved Successfully') - sheet refs (ai-projects patient_master.py / patient_form.py).
// Destructive: creates one patient (shared by the companies); no bill is saved. The sheet has no delete step.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const CHEMIST = 'QA Chemist';
const SECOND = 'QA GST Chemist';
const PARTY_BOX = '[formcontrolname="ledgerName"]';
const PATIENT = '[formcontrolname="PatientName"]';
const SEARCH = 'input[placeholder^="Search" i]:not(#controlRoomSearchField) >> visible=true';
const MODAL_MOBILE = 'xpath=//ngb-modal-window//input[@id="txtMobileNo" or contains(translate(@placeholder,"MOBILE","mobile"),"mobile") or contains(@formcontrolname,"obile")]';
const MODAL_NAME = 'xpath=(//ngb-modal-window//input[@id="txtName" or translate(@placeholder,"NAME","name")="name" or @formcontrolname="name" or @formcontrolname="Name" or @formcontrolname="patientName"])[1]';

test('Centerilized Patient = Yes: a patient made in one Chemist company is available in the other',
  { tag: ['@TC_CHEM_072', '@p3', '@sales', '@patient'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_072', createsData: true });
  const patient = os.freshName('QA_Pat_C072');
  const mobile = `9${Date.now().toString().slice(-9)}`;

  await test.step("Precondition: Control Room 'Centerilized Patient' = Yes in both companies", async () => {
    await app.useCompany(SECOND);
    await app.assertSetting('Centerilized Patient = Yes', { note: `${SECOND}: Centerilized Patient = Yes` });
    await app.useCompany(CHEMIST);
    await app.assertSetting('Centerilized Patient = Yes', { note: `${CHEMIST}: Centerilized Patient = Yes` });
  });

  await test.step('1. In QA Chemist open Master > Other Master > Patient', async () => {
    await patientMaster(app);
  });

  await test.step(`2. Click in the grid, press F2, enter Mobile ${mobile} and Name ${patient}, click Save`, async () => {
    await app.click('xpath=(//div[@role="row"][@row-index]//div[@role="gridcell"])[1]', { optional: true, note: 'Click in the grid' });
    await app.press('F2', { note: 'F2: add a patient' });
    await app.sleep(2);
    await app.fill(MODAL_MOBILE, mobile, { insideModal: true, note: `Mobile ${mobile}` });
    await app.fill(MODAL_NAME, patient, { insideModal: true, note: `Name ${patient}` });
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(.),"Save")]', { insideModal: true, note: 'Save' });
    await app.waitText('Record Saved Successfully');
    await os.home(app);
  });

  await test.step('3. Switch to the second Chemist company', async () => {
    await app.useCompany(SECOND);
  });

  await test.step(`4. Open Master > Other Master > Patient and search ${patient}`, async () => {
    await patientMaster(app);
    await app.fill(SEARCH, patient, { note: `Search ${patient}` });
    await app.sleep(3);
    await app.screenshot('TC_CHEM_072_second_company');
    await app.assertVisible(`xpath=//div[@role="row"][@row-index][not(ancestor::ngb-modal-window)]//div[@role="gridcell"][normalize-space()="${patient}"]`,
      { note: `${patient} (made in ${CHEMIST}) is listed in ${SECOND}` });
    await os.home(app);
  });

  await test.step(`5. Open Sale > Bill > Create, pick Cash and search the patient ${patient}`, async () => {
    await app.press('Alt+n', { note: 'Sale > Bill > Create (Alt+N)' });
    await app.waitText('Party Name');
    await app.sleep(3);
    await cashParty(app);
    await app.click(PATIENT, { note: 'Patient Name' });
    await app.press('Space', { target: PATIENT, note: 'Open the patient list' });
    await app.waitText('PATIENT LIST');
    await app.sleep(2);
    const search = 'xpath=(//ngb-modal-window//input[not(@type="checkbox")])[1]';
    await app.fill(search, patient, { insideModal: true, note: `Search ${patient}` });
    await app.sleep(3);
    await app.clickText(patient, { insideModal: true, note: `${patient} is selectable in ${SECOND}` });
    await app.press('Enter', { optional: true, ifText: 'PATIENT LIST', note: 'Take the patient' });
    await app.sleep(2);
    await app.assertValue(PATIENT, patient, { note: `Patient ${patient} is on the ${SECOND} bill` });
    await os.home(app);   // the bill is left unsaved (the sheet only searches the patient)
  });
});

// ------------------------------------------------------------------------------------------------ local steps

/** Master > Other Master > Patient (route /chemist/patient). */
async function patientMaster(app: App): Promise<void> {
  await app.goto('/chemist/patient');
  await app.sleep(4);
  await app.assertVisible(SEARCH, { note: 'The Patient list is open' });
}

/** The Cash ledger as party: taken in 'Select Party' when it opens (QA GST Chemist asks the party). */
async function cashParty(app: App): Promise<void> {
  const party = async () => (await app.page.locator(`${PARTY_BOX}:visible`).first().inputValue().catch(() => '')).trim();
  if (!(await party()) && !(await os.seen(app, 'Select Party'))) {
    await app.press('Enter', { note: 'Enter on Date' });
    await app.sleep(2.5);
  }
  if (!(await party()) && !(await os.seen(app, 'Select Party'))) {
    await app.click(PARTY_BOX, { note: 'Party box' });
    await app.press('Space', { target: PARTY_BOX, note: 'Open Select Party' });
    await app.waitText('Select Party');
  }
  if (await os.seen(app, 'Select Party')) {
    await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'Cash', { insideModal: true, note: 'Search Cash' });
    await app.sleep(2.5);
    await app.click('xpath=(//ngb-modal-window//div[@role="gridcell"][starts-with(normalize-space(),"Cash")])[1]', { insideModal: true, note: 'The Cash ledger' });
    await app.press('Enter', { note: 'Take the Cash ledger' });
    await app.sleep(2.5);
  }
  expect(await app.readValue(PARTY_BOX, 'party', { note: 'Party' }), 'the party is the Cash ledger').toMatch(/cash/i);
}
