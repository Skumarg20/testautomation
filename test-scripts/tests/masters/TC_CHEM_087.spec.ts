// TC_CHEM_087: Doctor form accepts Location Code, Pin No., WhatsApp No. and Commission %   (P3)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Company: QA Chemist (Chemist trade, business type 5); 'Doctor Master' = Yes is only read (app.assertSetting).
// Test data the script makes itself: doctor QA_DOC_C_<time> (sheet QA_DOC_C), deleted at the end.
// Screens: Doctor list /chemist/doctor, Create/F2 -> 'Create Doctor', Name #txtName (masters/TC_CHEM_083, live 11-Dec-2026).
// Boxes from add.doctor.component.html: Mobile No. #txtMobileNumber, Commission % #txtCommision, Location Code #txtLCode.
// Pin No. and WhatsApp No. have no recorded id: they are found by their captions (careportal:309561 field names).
// TODO live: Pin No. / WhatsApp No. boxes; whether they sit under a 'More' option.
// Expected (sheet): saved; reopening shows Location Code 12343, Pin No. 112233, WhatsApp No. 9000000008, Commission 1.00;
// Pin No. keeps at most 6 characters (usp_DoctorMasterSave @pinno nvarchar(6)).
// QUESTION: the sheet's mobile 9000000008 is fixed; the doctor is deleted at the end so a rerun does not meet it again.
// Destructive: creates one doctor in QA Chemist and deletes it.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const CO = 'QA Chemist';
const M = 'ngb-modal-window';
const MOBILE = '9000000008';
/** A text box of the doctor form found by its caption (label text). */
const box = (caption: string) => `xpath=(//${M}//*[self::label or self::span][contains(normalize-space(.),"${caption}")]/following::input[not(@type="hidden") and not(@type="checkbox")][1])[1]`;
const PIN = box('Pin No');
const WHATSAPP = box('WhatsApp');
const row = (name: string) => `xpath=//div[@role="row"][@row-index][contains(normalize-space(.),"${name}")]`;

test('Doctor form accepts Location Code, Pin No., WhatsApp No. and Commission %',
  { tag: ['@TC_CHEM_087', '@p3', '@masters', '@chemist'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_087', createsData: true });
  const doctor = os.freshName('QA_DOC_C');

  try {
    await app.useCompany(CO);
    await app.assertSetting('Doctor Master = Yes', { note: 'precondition (read only): Doctor Master = Yes' });

    await test.step('1. Open Master > Other Master > Doctor > Create', async () => {
      await app.goto('/chemist/doctor');
      await app.sleep(4);
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Doctor');
      await app.sleep(2);
    });

    await test.step(`2. Name: QA_DOC_C, Mobile No.: ${MOBILE}`, async () => {
      await app.fill('#txtName', doctor, { insideModal: true, note: `Name ${doctor}` });
      await app.fill('#txtMobileNumber', MOBILE, { insideModal: true, note: `Mobile No. ${MOBILE}` });
    });

    await test.step('3. Location Code: 12343', async () => {
      await app.fill('#txtLCode', '12343', { insideModal: true, note: 'Location Code 12343' });
    });

    await test.step('4. Pin No.: type 1122334 (7 digits) and look at what the field keeps', async () => {
      await app.click(PIN, { insideModal: true, note: 'Pin No.' });
      for (const k of '1122334') await app.press(k, { note: 'Pin No. 1122334' });
      const kept = await app.readValue(PIN, 'pin7', { note: 'what Pin No. keeps' });
      if (!app.failed) expect(kept.length, `Pin No. keeps at most 6 characters (kept "${kept}")`).toBeLessThanOrEqual(6);
    });

    await test.step('5. Pin No.: 112233', async () => {
      await app.fill(PIN, '112233', { insideModal: true, note: 'Pin No. 112233' });
      await app.assertValue(PIN, '112233');
    });

    await test.step(`6. WhatsApp No.: ${MOBILE}`, async () => {
      await app.fill(WHATSAPP, MOBILE, { insideModal: true, note: `WhatsApp No. ${MOBILE}` });
    });

    await test.step('7. Commission %: 1.00', async () => {
      await app.press('Control+a', { target: '#txtCommision' });
      await app.fill('#txtCommision', '1.00', { insideModal: true, note: 'Commission % 1.00' });
    });

    await test.step('8. Click Save and reopen QA_DOC_C', async () => {
      const toasts = os.watchToasts(app);
      await app.click(`xpath=(//${M}[contains(.,"Create Doctor")]//button[contains(normalize-space(),"Save")])[1]`, { insideModal: true, note: 'Save' });
      await app.sleep(3);
      const said = await toasts();
      await app.note(`after Save: ${said || '(no toast read)'}`);
      if (!app.failed) expect(said, 'the doctor is saved').toMatch(/Saved Successfully|Record Saved/i);
      await app.press('Escape', { optional: true, ifText: 'Create Doctor' });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(1.5);
      await app.goto('/chemist/doctor');
      await app.sleep(4);
      await app.fill('#SearchBox', doctor, { note: `Search ${doctor}` });
      await app.sleep(3);
      await app.click(row(doctor), { note: `Row ${doctor}` });
      await app.click(`${row(doctor)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${doctor}` });
      await app.waitText('Modify Doctor');
      await app.sleep(2);
      await app.screenshot('TC_CHEM_087_reopened');
      await app.assertValue('#txtLCode', '12343', { note: 'Location Code 12343' });
      await app.assertValue(PIN, '112233', { note: 'Pin No. 112233' });
      await app.assertValue(WHATSAPP, MOBILE, { note: `WhatsApp No. ${MOBILE}` });
      const commission = await app.readValue('#txtCommision', 'commission');
      if (!app.failed) expect(os.num(commission), 'Commission 1.00').toBe(1);
      if (!app.failed) expect(commission.trim(), 'Commission shows 1.00').toBe('1.00');
    });
  } finally {
    await app.cleanup(async () => {
      await app.press('Escape', { optional: true });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(1.5);
      await app.goto('/chemist/doctor');
      await app.sleep(3);
      await app.fill('#SearchBox', doctor, { optional: true });
      await app.sleep(3);
      await app.click(row(doctor), { optional: true });
      await app.click(`${row(doctor)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(2);
      await os.home(app);
    });
  }
});
