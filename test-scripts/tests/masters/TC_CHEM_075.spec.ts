// TC_CHEM_075: Create a doctor with name, registration no., hospital, specialisation and commission   (P2; QA Chemist)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Test data the script makes itself: doctor QA_DOC_A_<ddHHmmss> (the sheet's QA_DOC_A, which other cases use as QA data:
// masters/TC_CHEM_083 creates it), Mobile 9000000002, Reg. No. QA-REG-1, Hospital 'QA Hospital', Commission 5 (sheet values).
// The doctor stays in the company (no delete action is known for the Doctor List).
// Setting: Control Room 'Doctor Master' = Yes (ensureSetting).
// Destructive: creates a doctor.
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


test('Create a doctor with name, registration no., hospital, specialisation and commission',
  { tag: ['@TC_CHEM_075', '@p2', '@masters', '@doctor'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_075', createsData: true });
  const name = os.freshName('QA_DOC_A');
  let spec = '';

  try {
    await test.step('1. Open Master > Other Master > Doctor', async () => {
    await app.useCompany(COMPANY);
    await app.ensureSetting('Doctor Master = Yes');
      await doctorList(app);
    });

    await test.step("2. Click Create (the 'Create Doctor' window opens)", async () => {
      await createDoctorWindow(app);
    });

    await test.step('3-6. Mobile No.: 9000000002; Reg. No.: QA-REG-1; Name: QA_DOC_A; Hospital Name: QA Hospital', async () => {
      await typeField(app, 'MobileNo', '9000000002', 'Mobile No. 9000000002');
      await typeField(app, 'Regno', 'QA-REG-1', 'Reg. No. QA-REG-1');
      await typeField(app, 'Name', name, `Name ${name}`);
      await typeField(app, 'HosiptalName', 'QA Hospital', 'Hospital Name QA Hospital');
    });

    await test.step('7. Specialization: pick any value from the drop-down', async () => {
      spec = await pickSpecialization(app);
      if (!app.failed) expect(spec, 'a Specialization is chosen').toBeTruthy();
    });

    await test.step('8. Commission %: 5', async () => {
      await typeField(app, 'Commision', '5', 'Commission % 5');
    });

    await test.step('9. Click Save', async () => {
      const said = await saveDoctor(app);
      if (!app.failed) expect(said, "'Record Saved Successfully' message").toMatch(/Record Saved Successfully/i);
    });

    await test.step('10. Search QA_DOC_A in the list and open it with Edit', async () => {
      const n = await searchDoctor(app, name);
      if (!app.failed) expect(n, `${name} is listed`).toBe(1);
      const mobile = await cell(app, name, /^Mobile/);
      const reg = await cell(app, name, /^Reg/);
      const hosp = await cell(app, name, /^Hospital/);
      const status = await cell(app, name, /^Status/);
      await app.note(`row: mobile ${mobile}, reg ${reg}, hospital ${hosp}, status ${status}`);
      await app.screenshot('TC_CHEM_075_list');
      if (!app.failed) {
        expect(mobile, 'Mobile 9000000002').toBe('9000000002');
        expect(reg, 'Registration No. QA-REG-1').toBe('QA-REG-1');
        expect(hosp, 'Hospital QA Hospital').toBe('QA Hospital');
        expect(status, 'Status active').toMatch(/^\s*active\s*$/i);
      }
      await editDoctor(app, name);
      const specNow = (await app.readValue(field('Specializationname'), 'specNow')).trim();
      const comm = await app.readValue(field('Commision'), 'commission');
      await app.screenshot('TC_CHEM_075_edit');
      if (!app.failed) {
        expect(specNow, 'reopening shows the same Specialization').toBe(spec);
        expect(os.num(comm), 'reopening shows Commission 5').toBe(5);
      }
      await closeWindow(app);
    });
  } finally {
    await app.cleanup(async () => {
      await closeWindow(app);
      await os.home(app);
    });
  }
});
