// TC_CHEM_210: Patient & Doctor Name Must = Yes asks doctor and patient before the first item   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) typed names key by key and never checked what was asked.
// Test data the script makes itself (only when missing, kept as QA data): patient QA_PAT_A, doctor QA_DOC_A (Master >
// Patient / Doctor, masters/TC_CHEM_083 steps), item QA_OK_ITEM with a stocked batch (lib/testData).
// Settings: the Sale Bill's own Settings icon (#aControlRoomSetting, lib app.formSetting) 'Patient & Doctor Name Must'.
// The same setting is Control Room 'Patient & Doctor Name Y-must N-not necessary' (CR 4028): its value is read before
// the test and set back at the end (formSetting itself is not put back by the fixture).
// Not destructive: no bill is saved (Esc + Yes); the setting is put back.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';
import * as id from '../../lib/invoiceDesign';
import * as cr from '../../lib/controlRoom';
import { errText } from '../../lib/errors';

const CO = 'QA Chemist';
const PATIENT = 'QA_PAT_A';
const DOCTOR = 'QA_DOC_A';
const ITEM = 'QA_OK_ITEM';
const CR_LABEL = 'Patient & Doctor Name Y-must N-not necessary';
const FORM_LABEL = 'Patient & Doctor Name Must';

async function ensureMaster(app: App, url: string, name: string, createTitle: string, fill: () => Promise<void>): Promise<void> {
  if (app.failed) return;
  await app.goto(url);
  await app.sleep(4);
  await app.fill('#SearchBox', name, { note: `Search ${name}` });
  await app.sleep(4);
  if (await app.page.locator(`xpath=//div[@role="row"][@row-index][contains(normalize-space(.),"${name}")]`).count()) return;
  await app.note(`TEST DATA: ${name} is missing: creating it`);
  await app.press('F2');
  await app.waitText(createTitle);
  await app.sleep(2);
  await fill();
  await app.press('F10', { note: `Save ${name}` });
  await app.sleep(4);
  await app.press('Escape', { optional: true, ifText: createTitle });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

async function newBill(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('sale_bill', { note: 'Sale > Bill, F2' });
  await app.click('xpath=//input[contains(@class,"mydate")]', { note: 'Bill Date (closes Set Transaction Preferences)' });
  await app.sleep(1.5);
}

/** What the app shows now: open windows + the element that has the focus. */
async function shown(app: App): Promise<string> {
  const win = (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[])).join(' | ');
  const focus = await app.page.evaluate(() => {
    const e = document.activeElement as HTMLElement | null;
    return e ? `${e.getAttribute('formcontrolname') || ''} ${e.id || ''}` : '';
  }).catch(() => '');
  return `${win.replace(/\s+/g, ' ')} || focus: ${focus}`;
}

/** Steps 5: Cash Account, Enter, and try to reach the Product cell (Enter, then a click on it). */
async function tryProductCell(app: App): Promise<void> {
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account', { note: 'Cash Account left' });
  await app.press('Enter', { note: 'Enter from the party' });
  await app.sleep(1.5);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Try the Product cell of line 1' });
  await app.press('Space', { optional: true, unlessText: 'LIST', note: 'Space on the Product cell (Select Item when it is reachable)' });
  await app.sleep(2);
}

test('Patient & Doctor Name Must = Yes asks doctor and patient before the first item → QA Chemist → Sale Bill Settings: Patient & Doctor Name Must = Yes → Product cell without patient/doctor: patient and doctor asked → QA_PAT_A, QA_DOC_A → QA_OK_ITEM added → setting No → item cell reachable without patient/doctor',
  { tag: ['@TC_CHEM_210', '@p2', '@sales', '@patient'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_210', createsData: false });
  let was = '';

  await app.useCompany(CO);
  try {
    was = (await cr.readSetting(app.page, CR_LABEL)).value;
  } catch (e) {
    await app.note(`'${CR_LABEL}' could not be read: ${errText(e).split('\n')[0]}`);
  }
  await app.note(`Control Room '${CR_LABEL}' before the test: "${was}"`);
  await ensureMaster(app, '/chemist/patient', PATIENT, 'Create Patient', async () => {
    await app.fill('#txtMobileNo', '{{mobile}}', { insideModal: true });
    await app.fill('#txtName', PATIENT, { insideModal: true });
  });
  await ensureMaster(app, '/chemist/doctor', DOCTOR, 'Create Doctor', async () => {
    await app.fill('#txtName', DOCTOR, { insideModal: true });
  });
  const created = await td.ensureItem(app, ITEM);
  const stock = created ? 0 : await td.itemStock(app, ITEM);
  if (created || (stock !== null && stock <= 0)) await td.buyBatch(app, { item: ITEM, batch: 'QA_B_OK210', mmyy: '1228', qty: 20, supplier: 'QA_Supplier' });

  try {
    await test.step('1. Open Sale > Bill, F2', async () => {
      await newBill(app);
    });

    await test.step("2-4. Click the Settings icon on the Sale Bill; 'Patient & Doctor Name Must' = Yes; press Esc", async () => {
      await app.formSetting(`${FORM_LABEL} = Yes`);
      await app.press('Escape', { optional: true, ifText: 'Advance Setting', note: 'Esc' });
      await app.sleep(1.5);
    });

    await test.step('5-6. Leave Cash Account, press Enter, try to move to the Product cell without patient / doctor; watch what is asked', async () => {
      await tryProductCell(app);
      await app.screenshot('TC_CHEM_210_yes');
      if (app.failed) return;
      const s = await shown(app);
      await app.note(`With Yes, trying the Product cell: ${s}`);
      expect(s, 'With Yes: patient and doctor are asked before an item can be selected').toMatch(/patient|doctor/i);
      expect(s, 'With Yes: Select Item does not open before patient / doctor').not.toMatch(/Total no of items/i);
    });

    await test.step('7. Enter QA_PAT_A and QA_DOC_A, then add QA_OK_ITEM', async () => {
      await app.press('Escape', { optional: true, ifText: 'LIST', note: 'Close the list the app opened' });
      await app.click('[formcontrolname="PatientName"]', { note: 'Patient' });
      await app.press('Space');
      await app.waitText('PATIENT LIST');
      await app.clickText(PATIENT, { insideModal: true });
      await app.press('Enter', { optional: true, ifText: 'PATIENT LIST' });
      await app.sleep(2);
      await app.click('[formcontrolname="DoctorName"]', { note: 'Doctor' });
      await app.press('Space', { unlessText: 'DOCTOR LIST' });
      await app.waitText('DOCTOR LIST');
      await app.clickText(DOCTOR, { insideModal: true });
      await app.press('Enter', { optional: true, ifText: 'DOCTOR LIST' });
      await app.sleep(2);
      await app.assertValue('[formcontrolname="PatientName"]', PATIENT);
      await app.assertValue('[formcontrolname="DoctorName"]', DOCTOR);
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell of line 1' });
      await app.press('Space', { target: '#txt-itemLinkID-0', unlessText: 'Total no of items', note: 'Open Select Item' });
      await app.waitText('Total no of items', { note: 'After entering them the item can be added' });
      await app.fill('input#searchItems', ITEM, { insideModal: true });
      await app.sleep(2);
      await app.press('Enter', { target: 'input#searchItems' });
      await app.waitText('Closing Qty.');
      await app.press('Enter', { note: 'Take the batch' });
      await app.sleep(1.5);
      await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${ITEM}")])[1]`, { note: `${ITEM} is added` });
    });

    await test.step('8. Press Esc to close the bill and answer No / Discard so nothing is saved', async () => {
      await id.leaveSaleBill(app);
    });

    await test.step('9. Set the setting back to No and check the item cell is reachable without patient / doctor', async () => {
      await newBill(app);
      await app.formSetting(`${FORM_LABEL} = No`);
      await app.press('Escape', { optional: true, ifText: 'Advance Setting', note: 'Esc' });
      await app.sleep(1.5);
      await tryProductCell(app);
      await app.waitText('Total no of items', { note: 'With No: billing is allowed without patient and doctor (Select Item opens)' });
      await app.screenshot('TC_CHEM_210_no');
    });
  } finally {
    await app.cleanup(async () => {
      await id.leaveSaleBill(app);
      await os.home(app);
      // the value before the test, put back with the Control Room helper itself (app.setSetting would record the
      // test's own 'No' as the original and the fixture would set that back afterwards)
      if (was) {
        try {
          const r = await cr.setSetting(app.page, CR_LABEL, was);
          await app.note(`SETTING BACK ${r.label} = ${r.value}${r.changed ? '' : ' (already)'}`);
        } catch (e) {
          await app.note(`SETTING BACK FAILED ${CR_LABEL} = ${was}: ${errText(e).split('\n')[0]} (put it back by hand)`);
        }
      }
    });
  }
});
