// TC_CHEM_158: Pending Prescription asks a Pending Till date and lists prescriptions due by then   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Company: QA Chemist (business type 5); 'Prescription Master' = Yes is only read (app.assertSetting).
// Test data the script makes itself (fresh names): doctor QA_DOC_A_158_<t>, item QA_Itm158_<t> (no stock needed for a
// prescription line, masters/TC_CHEM_083), and two prescriptions dated today:
//   - Pres. for Days 1  -> ends tomorrow   (patient QA_PAT_B_158T_<t>)
//   - Pres. for Days 60 -> ends in 60 days (patient QA_PAT_B_158S_<t>)
// The sheet gives both to patient QA_PAT_B; two fresh patients keep the two rows apart in the list (a patient name is the
// only row text the test can rely on). Both prescriptions are deleted at the end.
// Screens: prescription create / pick lists / item line exactly as masters/TC_CHEM_083 (run live 11-Dec-2026). Pending
// Prescription: button #btnpnPrescription (prescription.list.component.html), dialog titled 'Pending Prescription' with a
// 'Pending Till' date box (loadprescription.component.ts). TODO live: the date box and the confirm button of the dialog.
// Expected (sheet): only the prescription due tomorrow is listed; the one due in 60 days is NOT.
// Destructive: creates 2 patients, a doctor, an item and 2 prescriptions; the prescriptions and the item are deleted.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const CO = 'QA Chemist';
const M = 'ngb-modal-window';
const LIST_ROWS = `() => [...document.querySelectorAll('[role=row][row-index]')].filter(r => r.getClientRects().length)
  .map(r => (r.innerText || '').split(/\\s+/).filter(Boolean).join(' ')).filter(Boolean).join(' || ')`;
const HIGHLIGHTED_ROW = `() => [...document.querySelectorAll('ngb-modal-window .ag-row-selected')]
  .map(r => (r.innerText || '').split(/\\s+/).filter(Boolean).join(' ')).filter(Boolean).join(' || ')`;
const presRow = (patient: string) => `xpath=//div[@role="row"][contains(normalize-space(.),"${patient}")][not(contains(@class,"ag-header"))]`;

async function waitFor(app: App, read: string, name: string, ms: number): Promise<string> {
  let got = '';
  for (const t0 = Date.now(); !app.failed && Date.now() - t0 < ms;) {
    got = String(await app.page.evaluate(read));
    if (got.includes(name)) break;
    await app.page.waitForTimeout(500);
  }
  return got;
}

/** Create `name` on the master list at `url` (Create/F2, F10) - masters/TC_CHEM_083 ensureMaster. */
async function createOnMaster(app: App, url: string, createTitle: string, fill: () => Promise<void>): Promise<void> {
  await app.goto(url);
  await app.sleep(4);
  await app.press('F2');
  await app.waitText(createTitle);
  await app.sleep(2);
  await fill();
  await app.press('F10');
  await app.sleep(4);
  await app.press('Escape', { optional: true, ifText: createTitle });
  await app.click('#btnYes', { optional: true, insideModal: true, timeoutMs: 3000 });
  await app.sleep(1.5);
}

/** PATIENT LIST / DOCTOR LIST: typing a name highlights its row; Enter only when it is the right one (TC_CHEM_083). */
async function pickFromList(app: App, name: string): Promise<void> {
  await app.click('#SearchBox', { insideModal: true });
  await app.press('Control+a');
  for (const ch of name) await app.press(ch);
  await waitFor(app, HIGHLIGHTED_ROW, name, 12000);
  await app.assertVisible(`xpath=//${M}//div[contains(@class,"ag-row-selected")][contains(normalize-space(.),"${name}")]`);
  await app.press('Enter');
  await app.page.waitForTimeout(2500);
}

/** Prescription > Create: Pres. for Days `days`, patient, doctor, one item line (Dose 1, Qty 1, Unit, *Days Yes), Save. */
async function createPrescription(app: App, days: number, patient: string, doctor: string, item: string): Promise<void> {
  await app.goto('/chemist/prescription');
  await app.waitText('Prescription List');
  await app.sleep(2);
  await app.press('F2');
  await app.waitText('Create Prescription Master');
  await app.sleep(3);
  await app.fill('#txtPresForDay', String(days), { note: `Pres. for Days ${days} (Pres. Date today)` });
  await app.click('button#txtPatientCode');
  await app.waitText('PATIENT LIST');
  await app.sleep(1.5);
  await pickFromList(app, patient);
  await app.assertValue('#txtPatientName', patient);
  if (!app.failed && !(await app.page.getByText('DOCTOR LIST').first().isVisible().catch(() => false))) await app.click('button#txtdoctorCode');
  await app.waitText('DOCTOR LIST');
  await app.sleep(1.5);
  await pickFromList(app, doctor);
  await app.assertValue('#txtDoctorName', doctor);
  if (!app.failed) await app.page.locator('#txtisMore').focus();
  await app.press('Enter');
  await app.page.waitForTimeout(1500);
  await app.assertVisible('#txt-itemLinkID-0:focus');
  await app.press('Space');
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('#searchItems', item, { insideModal: true });
  await app.page.waitForTimeout(3000);
  await app.press('Enter');
  await app.page.waitForTimeout(2500);
  await app.assertVisible(`xpath=//div[@role="row"][@row-index="0"]//div[@col-id="itemLinkID"][contains(normalize-space(),"${item}")]`);
  await app.assertVisible('#txt-Dose-0:focus');
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-Quantity-0:focus');
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#drpunit-UnitLinkid-0:focus');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.select('#drp-Yesno-0', 'Yes');
  await app.page.waitForTimeout(1000);
  await app.click('#btn-Save');
  await app.sleep(3);
  await app.goto('/chemist/prescription');
  await app.waitText('Prescription List');
  await app.sleep(3);
  await app.assertVisible(presRow(patient), { note: `prescription of ${patient} is saved and listed` });
}

async function deletePrescription(app: App, patient: string): Promise<void> {
  await app.goto('/chemist/prescription');
  await app.sleep(3);
  await app.click(presRow(patient), { optional: true, timeoutMs: 4000 });
  await app.click(`${presRow(patient)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, timeoutMs: 4000 });
  await app.waitText('Are you sure you want to delete the selected Record?', { optional: true, timeoutMs: 6000 });
  await app.click('#btnYes', { optional: true, insideModal: true, timeoutMs: 3000 });
  await app.sleep(3);
}

test('Pending Prescription asks a Pending Till date and lists prescriptions due by then',
  { tag: ['@TC_CHEM_158', '@p2', '@masters', '@chemist'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_158', createsData: true });
  const doctor = os.freshName('QA_DOC_A_158');
  const patTomorrow = os.freshName('QA_PAT_B_158T');
  const pat60 = os.freshName('QA_PAT_B_158S');
  const item = os.freshName('QA_Itm158');
  let rows = '';

  try {
    await app.useCompany(CO);
    await app.assertSetting('Prescription Master = Yes', { note: 'precondition (read only)' });
    // ---- preconditions (test data)
    for (const p of [patTomorrow, pat60]) {
      await createOnMaster(app, '/chemist/patient', 'Create Patient', async () => {
        await app.fill('#txtMobileNo', '{{mobile}}', { insideModal: true });
        await app.fill('#txtName', p, { insideModal: true });
      });
    }
    await createOnMaster(app, '/chemist/doctor', 'Create Doctor', async () => {
      await app.fill('#txtName', doctor, { insideModal: true });
    });
    await td.ensureItem(app, item);
    await createPrescription(app, 1, patTomorrow, doctor, item);     // ends tomorrow
    await createPrescription(app, 60, pat60, doctor, item);          // ends in 60 days

    await test.step('1. Open Master > Other Master > Prescription (Prescription List)', async () => {
      await app.goto('/chemist/prescription');
      await app.waitText('Prescription List');
      await app.sleep(3);
    });

    await test.step('2. Click Pending Prescription', async () => {
      await app.click('#btnpnPrescription', { note: 'Pending Prescription' });
      await app.waitText('Pending Prescription');
      await app.sleep(1.5);
    });

    await test.step("3. In the 'Pending Prescription' dialog set Pending Till = today + 7", async () => {
      const till = `xpath=(//${M}//*[contains(normalize-space(text()),"Pending Till")]/following::input[not(@type="hidden")][1])[1]`;
      await app.click(till, { insideModal: true, note: 'Pending Till' });
      await app.press('Control+a', { target: till });
      await app.fill(till, '{today+7}', { insideModal: true, note: 'Pending Till = today + 7' });
      await app.press('Tab', { target: till });
    });

    await test.step('4. Confirm', async () => {
      await app.click(`xpath=(//${M}//button[normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"Show") or contains(normalize-space(),"Load") or contains(normalize-space(),"Save")])[last()]`,
        { insideModal: true, note: 'Confirm' });
      await app.sleep(4);
    });

    await test.step('5. Read the list', async () => {
      rows = String(await app.page.evaluate(LIST_ROWS));
      await app.note(`Pending prescriptions till today + 7: ${rows || '(none)'}`);
      await app.screenshot('TC_CHEM_158');
      if (!app.failed) {
        expect(rows, `the prescription due tomorrow (${patTomorrow}) is listed`).toContain(patTomorrow);
        expect(rows, `the prescription due in 60 days (${pat60}) is NOT listed`).not.toContain(pat60);
      }
    });
  } finally {
    await app.cleanup(async () => {
      await app.press('Escape', { optional: true });
      await app.click('#btnYes', { optional: true, insideModal: true, timeoutMs: 3000 });
      for (const p of [patTomorrow, pat60]) await deletePrescription(app, p);
      await os.home(app);
    });
  }
});

