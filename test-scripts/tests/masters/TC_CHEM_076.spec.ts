// TC_CHEM_076: Create doctor with a duplicate name is flagged while typing   (P2; QA Chemist)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Test data the script makes itself: the precondition doctor QA_DOC_A_<ddHHmmss> with Mobile 9000000002 (the sheet's
// QA_DOC_A), made through Create Doctor; it stays in the company.
// 'Flagged' = the Name box is marked (class invalid / duplicate / error) or the window shows a duplicate / already-exists
// text. QUESTION (sheet ref 3): the exact duplicate text is UNVERIFIED, and so is whether 'same name + different mobile is
// not flagged' is the intended rule (the sheet asserts the current code rule, checkDuplicateName).
// Data note: step 6 types the same name again after the mobile change, so the while-typing check runs on it again.
// Setting: Control Room 'Doctor Master' = Yes (ensureSetting).
// Destructive: creates one doctor.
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


/** Is the Name box of the open doctor window flagged as duplicate? */
async function nameFlagged(app: App): Promise<boolean> {
  return app.page.evaluate((sel) => {
    const box = document.evaluate(sel, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue as HTMLElement | null;
    const marked = !!box && /invalid|duplicate|error|is-invalid/i.test(box.className || '');
    const wins = [...document.querySelectorAll('ngb-modal-window')].filter((e) => (e as HTMLElement).getClientRects().length);
    const txt = wins.length ? ((wins[wins.length - 1] as HTMLElement).innerText || '') : '';
    return marked || /duplicate|already exist/i.test(txt);
  }, field('Name').replace(/^xpath=/, '')).catch(() => false);
}

test('Create doctor with a duplicate name is flagged while typing',
  { tag: ['@TC_CHEM_076', '@p2', '@masters', '@doctor'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_076', createsData: true });
  const name = os.freshName('QA_DOC_A');

  try {
    await test.step(`Precondition: doctor ${name} exists with Mobile 9000000002`, async () => {
    await app.useCompany(COMPANY);
    await app.ensureSetting('Doctor Master = Yes');
      await addDoctor(app, { name, mobile: '9000000002', reg: 'QA-REG-1', hospital: 'QA Hospital', commission: '5' });
      const n = await searchDoctor(app, name);
      if (!app.failed) expect(n, `${name} is listed once`).toBe(1);
    });

    await test.step('1. Open Master > Other Master > Doctor and click Create', async () => {
      await doctorList(app);
      await createDoctorWindow(app);
    });

    await test.step('2. Mobile No.: 9000000002', async () => {
      await typeField(app, 'MobileNo', '9000000002', 'Mobile No. 9000000002');
    });

    await test.step('3-4. Name: type qa_doc_a (other case); look at the Name field while typing', async () => {
      await typeField(app, 'Name', name.toLowerCase(), `Name ${name.toLowerCase()} (other case)`);
      await app.sleep(1.5);
      await app.screenshot('TC_CHEM_076_same_mobile');
      if (!app.failed) expect(await nameFlagged(app), 'same name + same mobile: Name is flagged as duplicate while typing').toBe(true);
    });

    await test.step('5. Click Save', async () => {
      const said = await saveDoctor(app);
      if (!app.failed) expect(said, 'no second doctor is saved').not.toMatch(/Record Saved Successfully/i);
    });

    await test.step('6. Change Mobile No. to 9000000009, keep the same name, and look at the Name field again', async () => {
      await typeField(app, 'MobileNo', '9000000009', 'Mobile No. 9000000009');
      await typeField(app, 'Name', name.toLowerCase(), 'the same name again');
      await app.sleep(1.5);
      await app.screenshot('TC_CHEM_076_other_mobile');
      if (!app.failed) expect(await nameFlagged(app), 'same name + different mobile: not flagged (current code rule)').toBe(false);
    });

    await test.step('7. Close without saving', async () => {
      await closeWindow(app);
      const n = await searchDoctor(app, name);
      if (!app.failed) expect(n, `no second ${name} is created`).toBe(1);
    });
  } finally {
    await app.cleanup(async () => {
      await closeWindow(app);
      await os.home(app);
    });
  }
});
