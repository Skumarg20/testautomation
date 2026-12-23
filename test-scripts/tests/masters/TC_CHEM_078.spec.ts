// TC_CHEM_078: Deactivate a doctor (Status inactive) and check the doctor list on the bill   (P3; QA Chemist)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Test data the script makes itself: doctor QA_DOC_A_<ddHHmmss> (the sheet's QA_DOC_A, active) and a second active doctor
// QA_DOC_K_<ddHHmmss>: the bill's Doctor List must offer that one, so the search of the list is shown to work and the
// 'not offered' check proves something. Both stay in the company; QA_DOC_A_<time> is reactivated (step 7).
// Bill: Sale > Bill (Alt+N), party Cash; Doctor Name box [formcontrolname="DoctorName"] and Space -> 'Doctor List'
// (sales/TC_CHEM_066; careportal 309561). The bill is discarded, never saved.
// QUESTION (sheet ref 3): that the bill's doctor list leaves out inactive doctors was not confirmed in code; the sheet's
// expected result is asserted. The 'Doctor List' title of the bill window is assumed as in TC_CHEM_066.
// Setting: Control Room 'Doctor Master' = Yes (ensureSetting).
// Destructive: creates two doctors; deactivates and reactivates one; no bill saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';

// ---- Doctor master, local to this spec (lib/ has no doctor helper; no doctor-master spec has run live yet). Route
// /chemist/doctor and the 'Doctor List' / 'Create Doctor' titles: careportal 296845 + newmarg-webangular20
// doctormaster.component.ts (sheet refs). Form fields by their formcontrolname (AddDoctor form: MobileNo, Regno, Name,
// HosiptalName, Specializationname, Commision, isActive). List cells are read by their column header.
const COMPANY = 'QA Chemist';
const MODAL = '(//ngb-modal-window)[last()]';
const field = (name: string) => `xpath=${MODAL}//*[@formcontrolname="${name}"]`;
const LIST_SEARCH = 'xpath=(//input[starts-with(@placeholder,"Search")][not(ancestor::ngb-modal-window)][not(@id="controlRoomSearchField")])[1]';
const docRow = (name: string) => `//div[@role="row"][.//div[@col-id][translate(normalize-space(),"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz")="${name.toLowerCase()}"]]`;

/** Master > Other Master > Doctor (route /chemist/doctor): the 'Doctor List'. */
async function doctorList(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/chemist/doctor', { note: 'Master > Other Master > Doctor' });
  await app.waitText('Doctor List');
  await app.sleep(3);
}

/** 'Create' on the Doctor List: the 'Create Doctor' window. */
async function createDoctorWindow(app: App): Promise<void> {
  await app.click('xpath=//button[contains(normalize-space(.),"Create")][not(ancestor::ngb-modal-window)] >> visible=true >> nth=0', { note: 'Create' });
  await app.waitText('Create Doctor');
  await app.sleep(2);
}

/** Type a value in a field of the doctor window (key by key: the window checks while typing). */
async function typeField(app: App, name: string, value: string, note = ''): Promise<void> {
  await app.click(field(name), { insideModal: true });
  await app.press('Control+a', { target: field(name) });
  await app.press('Backspace', { target: field(name) });
  for (const ch of value) await app.press(ch, { target: field(name), note: note || `${name} = ${value}` });
}

/** Specialization: any value of the drop-down; returns the value taken. */
async function pickSpecialization(app: App): Promise<string> {
  const box = app.page.locator(field('Specializationname')).first();
  const isSelect = !app.failed && await box.evaluate((e) => e.tagName === 'SELECT').catch(() => false);
  if (isSelect) {
    const opt = await box.evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim())
      .find((t) => t && !/^-*\s*select/i.test(t)) || '').catch(() => '');
    if (!app.failed) expect(opt, 'the Specialization drop-down offers a value').toBeTruthy();
    await app.select(field('Specializationname'), opt, { insideModal: true, note: `Specialization ${opt}` });
  } else {
    await app.click(field('Specializationname'), { insideModal: true, note: 'Specialization drop-down' });
    await app.sleep(1.5);
    await app.click('xpath=(//*[@role="option"] | //ng-dropdown-panel//*[contains(@class,"ng-option")] | //*[contains(@class,"dropdown-item")])[1]',
      { insideModal: true, note: 'the first value of the drop-down' });
    await app.sleep(1);
  }
  return (await app.readValue(field('Specializationname'), 'specialization')).trim();
}

/** Save in the doctor window; returns the messages seen. */
async function saveDoctor(app: App): Promise<string> {
  const mark = (await getToasts(app.page)).length;
  await app.click(`xpath=${MODAL}//button[contains(normalize-space(.),"Save")]`, { insideModal: true, note: 'Save' });
  await app.sleep(3);
  const toasts = (await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '')).join(' | ');
  const wins = await app.page.evaluate(() => [...document.querySelectorAll('ngb-modal-window, .modal.show, .swal2-popup')]
    .filter((e) => (e as HTMLElement).getClientRects().length).map((e) => ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ')).join(' | ')).catch(() => '');
  await app.note(`after Save: ${toasts} | ${wins.slice(0, 300)}`);
  return `${toasts} | ${wins}`;
}

/** A doctor made by the script: Create, Mobile, Reg. No., Name, Hospital, a Specialization, Commission, Save. */
async function addDoctor(app: App, d: { name: string; mobile: string; reg: string; hospital: string; commission: string }): Promise<string> {
  await doctorList(app);
  await createDoctorWindow(app);
  await typeField(app, 'MobileNo', d.mobile, `Mobile No. ${d.mobile}`);
  await typeField(app, 'Regno', d.reg, `Reg. No. ${d.reg}`);
  await typeField(app, 'Name', d.name, `Name ${d.name}`);
  await typeField(app, 'HosiptalName', d.hospital, `Hospital Name ${d.hospital}`);
  const spec = await pickSpecialization(app);
  await typeField(app, 'Commision', d.commission, `Commission % ${d.commission}`);
  const said = await saveDoctor(app);
  if (!app.failed) expect(said, "'Record Saved Successfully'").toMatch(/Record Saved Successfully/i);
  return spec;
}

/** Search the Doctor List for `name`; number of rows showing it (letter case ignored). */
async function searchDoctor(app: App, name: string): Promise<number> {
  await doctorList(app);
  await app.fill(LIST_SEARCH, name, { note: `Search ${name}` });
  await app.sleep(3);
  return app.page.locator(`xpath=${docRow(name)}`).count();
}

/** Text of the column headed `header` (regex) in the row of `name`. */
async function cell(app: App, name: string, header: RegExp): Promise<string> {
  return app.page.evaluate(([n, src]) => {
    const re = new RegExp(src, 'i');
    const head = [...document.querySelectorAll('.ag-header-cell[col-id]')].find((x) => re.test(((x as HTMLElement).innerText || '').trim()));
    if (!head) return '(no such column)';
    const id = head.getAttribute('col-id');
    const row = [...document.querySelectorAll('[role=row][row-index]')].find((r) => [...r.querySelectorAll('[col-id]')]
      .some((c) => ((c as HTMLElement).innerText || '').trim().toLowerCase() === n.toLowerCase()));
    const idx = row?.getAttribute('row-index');
    const c = [...document.querySelectorAll(`[role=row][row-index="${idx}"] [col-id="${id}"]`)].pop() as HTMLElement | undefined;
    if (!c) return '';
    const chk = c.querySelector('input[type=checkbox]') as HTMLInputElement | null;
    return chk ? (chk.checked ? 'Active' : 'Inactive') : (c.innerText || '').trim();
  }, [name, header.source] as [string, string]).catch(() => '');
}

/** Edit (Action column) of the doctor's row: the doctor window opens with the doctor. */
async function editDoctor(app: App, name: string): Promise<void> {
  await searchDoctor(app, name);
  await app.click(`xpath=(${docRow(name)}//*[self::button or self::a or self::i or self::span][starts-with(@id,"Grideditbtn") or contains(translate(@title,"EDIT","edit"),"edit") or contains(translate(@class,"EDIT","edit"),"edit")])[1]`,
    { note: `Edit ${name}` });
  await app.sleep(2);
  await app.assertVisible(field('Name'), { note: 'the doctor window is open' });
  const shown = (await app.readValue(field('Name'), 'docName')).trim();
  if (!app.failed) expect(shown.toLowerCase(), `the window shows ${name}`).toBe(name.toLowerCase());
}

/** Close the doctor window without saving. */
async function closeWindow(app: App): Promise<void> {
  await app.press('Escape', { optional: true, note: 'Close without saving' });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Close without saving: Yes (when asked)' });
  await app.sleep(1.5);
}


import * as pur from '../../lib/purchaseSteps';

const DOCTOR_BOX = '[formcontrolname="DoctorName"] >> visible=true >> nth=-1';
const ACTIVE = field('isActive');

/** Set Active (isActive) of the open doctor window to `on` and Save. */
async function setActive(app: App, on: boolean): Promise<void> {
  const now = !app.failed && await app.page.locator(ACTIVE).first().isChecked().catch(() => !on);
  if (now !== on) await app.click(ACTIVE, { insideModal: true, note: `Active ${on ? 'on' : 'off'}` });
  await app.sleep(1);
  const after = !app.failed && await app.page.locator(ACTIVE).first().isChecked().catch(() => !on);
  if (!app.failed) expect(after, `Active is ${on ? 'on' : 'off'}`).toBe(on);
  const said = await saveDoctor(app);
  if (!app.failed) expect(said, 'the change is saved').toMatch(/success/i);
}

/** Rows of the open bill 'Doctor List' after searching `name`. */
async function offered(app: App, name: string): Promise<number> {
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[starts-with(@placeholder,"Search") or @id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  return app.page.locator(`xpath=(//ngb-modal-window)[last()]${docRow(name)}`).count();
}

test('Deactivate a doctor (Status inactive) and check the doctor list on the bill',
  { tag: ['@TC_CHEM_078', '@p3', '@masters', '@doctor'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_078', createsData: true });
  const name = os.freshName('QA_DOC_A');
  const control = os.freshName('QA_DOC_K');
  let deactivated = false;

  try {
    await test.step(`Precondition: doctor ${name} exists and is active (and the active control doctor ${control})`, async () => {
    await app.useCompany(COMPANY);
    await app.ensureSetting('Doctor Master = Yes');
      await addDoctor(app, { name, mobile: '9000000002', reg: 'QA-REG-1', hospital: 'QA Hospital', commission: '5' });
      await addDoctor(app, { name: control, mobile: '9000000002', reg: 'QA-REG-2', hospital: 'QA Hospital', commission: '5' });
    });

    await test.step('1-2. Open Master > Other Master > Doctor; edit QA_DOC_A', async () => {
      await editDoctor(app, name);
    });

    await test.step('3. Turn Active (isActive) off and click Save', async () => {
      deactivated = true;
      await setActive(app, false);
    });

    await test.step('4. Check the Status column of QA_DOC_A', async () => {
      await searchDoctor(app, name);
      const status = await cell(app, name, /^Status/);
      await app.screenshot('TC_CHEM_078_status');
      if (!app.failed) expect(status, 'Status of QA_DOC_A shows inactive').toMatch(/in-?active|de-?active/i);
    });

    await test.step('5. Open Sale > Bill > Create and pick Cash', async () => {
      await os.home(app);
      await app.press('Alt+n', { note: 'Sale > Bill > Create (Alt+N)' });
      await app.waitText('Select Party');
      await app.sleep(2);
      await pur.pickParty(app, 'Cash');
    });

    await test.step('6. In Doctor Name press Spacebar to open the Doctor List and search QA_DOC_A', async () => {
      await app.click(DOCTOR_BOX, { note: 'Doctor Name' });
      await app.press('Space', { target: DOCTOR_BOX, note: 'Spacebar: Doctor List' });
      await app.waitText('Doctor List');
      await app.sleep(1.5);
      const n = await offered(app, name);
      await app.screenshot('TC_CHEM_078_bill_list');
      const k = await offered(app, control);
      if (!app.failed) {
        expect(k, `the list search works: the active doctor ${control} is offered`).toBeGreaterThan(0);
        expect(n, 'QA_DOC_A is not offered in the Doctor List of a new bill').toBe(0);
      }
    });

    await test.step('7. Discard the bill; reactivate QA_DOC_A', async () => {
      await os.home(app);   // Esc, 'data will be lost?' Yes: the bill is not saved
      await editDoctor(app, name);
      await setActive(app, true);
      deactivated = false;
      await searchDoctor(app, name);
      const status = await cell(app, name, /^Status/);
      if (!app.failed) expect(status, 'QA_DOC_A is active again').toMatch(/^\s*active\s*$/i);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await closeWindow(app);
      await os.home(app);
      if (deactivated) {
        await editDoctor(app, name);
        await setActive(app, true);
      }
      await os.home(app);
    });
  }
});
