// TC_CHEM_077: Doctor mobile number length is validated on focus out   (P3; QA Chemist)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Test data: none saved (the window is closed without saving).
// 'Rejected' = after Tab the Mobile box is marked (class invalid / error), or an error / alert / toast names the mobile.
// QUESTION (sheet ref 2): the exact error text, and whether letters are blocked while typing or on focus out, are
// UNVERIFIED; if the box cuts 11 digits to 10 (maxlength) the sheet's 'rejected' still has to show as a flag or error.
// Setting: Control Room 'Doctor Master' = Yes (ensureSetting).
// Destructive: no.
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


const MOBILE = field('MobileNo');

/** Type `value` in Mobile No., Tab; returns [flagged, value now in the box, messages]. */
async function mobileTab(app: App, value: string): Promise<[boolean, string, string]> {
  const mark = (await getToasts(app.page)).length;
  await typeField(app, 'MobileNo', value, `Mobile No. ${value}`);
  await app.press('Tab', { target: MOBILE, note: 'Tab (focus out)' });
  await app.sleep(1.5);
  const now = app.failed ? '' : await app.page.locator(MOBILE).first().inputValue().catch(() => '');
  const toasts = (await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '')).join(' | ');
  const state = await app.page.evaluate((sel) => {
    const box = document.evaluate(sel, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue as HTMLElement | null;
    const marked = !!box && /invalid|error/i.test(box.className || '');
    const errs = [...document.querySelectorAll('ngb-modal-window .invalid-feedback, ngb-modal-window .text-danger, ngb-modal-window .error, .swal2-popup')]
      .filter((e) => (e as HTMLElement).getClientRects().length).map((e) => ((e as HTMLElement).innerText || '').trim()).filter(Boolean).join(' | ');
    return { marked, errs };
  }, MOBILE.replace(/^xpath=/, '')).catch(() => ({ marked: false, errs: '' }));
  const said = `${toasts} | ${state.errs}`;
  const flagged = state.marked || /mobile|invalid|digit|length/i.test(said);
  await app.note(`Mobile ${value}: box holds ${JSON.stringify(now)}, flagged ${flagged}, messages ${said}`);
  await app.click('xpath=(//ngb-modal-window)[last()][not(.//*[@formcontrolname="MobileNo"])]//button[normalize-space()="OK" or normalize-space()="Ok"]',
    { insideModal: true, optional: true, note: 'Close an alert (when one came)' });
  return [flagged, now, said];
}

test('Doctor mobile number length is validated on focus out',
  { tag: ['@TC_CHEM_077', '@p3', '@masters', '@doctor'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_077', createsData: false });

  try {
    await test.step('1. Open Master > Other Master > Doctor and click Create', async () => {
    await app.useCompany(COMPANY);
    await app.ensureSetting('Doctor Master = Yes');
      await doctorList(app);
      await createDoctorWindow(app);
    });

    await test.step('2. Mobile No.: 900000000 (9 digits), press Tab', async () => {
      const [flagged] = await mobileTab(app, '900000000');
      if (!app.failed) expect(flagged, '9 digits: mobile rejected on focus out (error / field flagged)').toBe(true);
    });

    await test.step('3. Mobile No.: 90000000011 (11 digits), press Tab', async () => {
      const [flagged] = await mobileTab(app, '90000000011');
      if (!app.failed) expect(flagged, '11 digits: mobile rejected on focus out (error / field flagged)').toBe(true);
    });

    await test.step('4. Mobile No.: type abcdefghij, press Tab', async () => {
      const [flagged, now] = await mobileTab(app, 'abcdefghij');
      if (!app.failed) expect(!/[a-z]/i.test(now) || flagged, 'letters are not accepted in Mobile No.').toBe(true);
    });

    await test.step('5. Mobile No.: 9000000006 (10 digits), press Tab', async () => {
      const [flagged, now] = await mobileTab(app, '9000000006');
      await app.screenshot('TC_CHEM_077_10_digits');
      if (!app.failed) {
        expect(now, '10 digits: accepted as typed').toBe('9000000006');
        expect(flagged, '10 digits: no error').toBe(false);
      }
    });

    await test.step('6. Close without saving', async () => {
      await closeWindow(app);
    });
  } finally {
    await app.cleanup(async () => {
      await closeWindow(app);
      await os.home(app);
    });
  }
});
