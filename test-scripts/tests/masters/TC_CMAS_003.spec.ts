// TC_CMAS_003: A predefined account group cannot be edited   (P2)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the old AI script (never run): same path, but the name box is the live #txtGroupName and a
// wrongly accepted rename is put back.
// Screens / ids: backend/knowledge/e2e_specs/ledger-master-crud.md (live 2026-10-08): Account Group List, row Edit/F3,
// "Modify Account Group", #txtGroupName, #btn-Update, toast "Record Updated Successfully.", tree name col-id="name".
// Server rule: margerpdal/AccountGroup.cs:309 CanEditAccountGroup (sheet refs).
// Test data: the predefined group Sundry Debtors. Nothing is created.
// Safety: should the app wrongly accept the rename, the clean-up renames "Sundry Debtors QA" back to "Sundry Debtors".
// QUESTION: the refusal text, and whether Edit is blocked before the form opens or only on Update, are UNVERIFIED (sheet
// refs); both ways are accepted, the message shown is logged.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';
const RENAMED = 'Sundry Debtors QA';
const M = 'ngb-modal-window';
const SEARCH = 'input[placeholder="Search here.."]';
const YES = `${M} #btnYes >> visible=true`;

type Note = { kind: string; text: string };
/** Toasts (.notifier__notification) shown from now on, with their kind (success / warning / error, from the class). */
function watchNotes(app: App): () => Promise<Note[]> {
  const page = app.page;
  const armed = page.evaluate(() => {
    const w = window as unknown as { __m5N?: { kind: string; text: string }[]; __m5O?: MutationObserver };
    document.querySelectorAll('.notifier__notification').forEach((e) => e.setAttribute('data-m5old', '1'));
    w.__m5N = [];
    w.__m5O?.disconnect();
    const grab = () => document.querySelectorAll('.notifier__notification:not([data-m5old])').forEach((e) => {
      const text = ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      const kind = (/notifier__notification--(\w+)/.exec(String(e.className)) || [])[1] || '';
      if (text && !w.__m5N!.some((x) => x.text === text)) w.__m5N!.push({ kind, text });
    });
    w.__m5O = new MutationObserver(grab);
    w.__m5O.observe(document.body, { childList: true, subtree: true });
  }).catch(() => undefined);
  return async () => {
    await armed;
    return (await page.evaluate(() => (window as unknown as { __m5N?: { kind: string; text: string }[] }).__m5N || []).catch(() => [])) as Note[];
  };
}
/** The first toast matching `re` within `ms` (undefined when none came). */
async function waitNote(app: App, read: () => Promise<Note[]>, re: RegExp, ms = 10000): Promise<Note | undefined> {
  for (let t = 0; t <= ms; t += 250) {
    const hit = (await read()).find((n) => re.test(n.text));
    if (hit) return hit;
    await app.page.waitForTimeout(250);
  }
  return undefined;
}
/** Text of the open windows (an alert can be a window, not a toast). */
async function windowsText(app: App): Promise<string> {
  return (await app.page.locator(`${M}:visible`).allInnerTexts().catch(() => [] as string[])).join(' | ').replace(/\s+/g, ' ');
}

/** A name no other run uses: <prefix><ddHHmmss>. */
function stamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

/** Leave the open window with Esc (answers Yes when it asks to close). */
async function closeWindow(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc' });
  await app.sleep(1.5);
  await app.click(YES, { optional: true, insideModal: true, note: 'Close? Yes (when asked)' });
  await app.sleep(1);
}

/** Type `text` in the list's Search box. */
async function searchList(app: App, text: string): Promise<void> {
  await app.fill(SEARCH, text, { note: `Search ${text}` });
  await app.sleep(2.5);
}

/** A row of the Account Group tree whose name cell (col-id "name", live 2026-10-08) is exactly `name`. */
const groupRow = (name: string) => `//div[@role="row"][.//div[@col-id="name"][normalize-space()="${name}"]]`;
const groupCount = (app: App, name: string) => app.page.locator(`xpath=${groupRow(name)}`).count();
const GROUP_NAME = '#txtGroupName';

/** Master > Accounts Master > Group from the side menu ("Account Group List"). */
async function openGroupList(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Group', { insideModal: true, note: 'Menu search: Group' });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Accounts Master / Group"]', { insideModal: true, note: 'Master > Accounts Master > Group' });
  await app.waitText('Account Group List');
  await app.sleep(2);
}

/** Under Group typeahead (#drpAccountGroup in the group form, live 2026-10-08): type `typed`, click the option `option`. */
async function pickUnderGroup(app: App, typed: string, option: string): Promise<void> {
  await app.click('#drpAccountGroup', { insideModal: true, note: 'Under Group' });
  await app.press('Control+a');
  for (const k of typed) await app.press(k);
  await app.sleep(2.5);
  await app.click(`xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="${option}"]`, { note: `Under Group ${option}` });
  await app.sleep(1);
}

/** Test data: group `name` under Indirect Expenses (Create/F2, Save, "Record Saved Successfully."). */
async function createGroup(app: App, name: string): Promise<void> {
  await openGroupList(app);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Account Group');
  await app.sleep(1.5);
  await app.fill(GROUP_NAME, name, { insideModal: true, note: `Group Name ${name}` });
  await pickUnderGroup(app, 'Indirect', 'Indirect Expenses');
  if (app.failed) return;
  const notes = watchNotes(app);
  await app.click('#btn-Save', { insideModal: true, note: 'Save' });
  if (app.failed) return;
  expect(await waitNote(app, notes, /Record Saved Successfully/i), `TEST DATA: group ${name} saved`).toBeTruthy();
  await closeWindow(app);
}

/** Clean-up: delete the group `name` when it is listed (Delete, Yes). */
async function deleteGroup(app: App, name: string): Promise<void> {
  await openGroupList(app);
  await searchList(app, name);
  for (let i = 0; i < 3 && (await groupCount(app, name)); i++) {
    await app.click(`xpath=(${groupRow(name)}//button[starts-with(@id,"Griddeletetbtn")])[1]`, { note: `Delete ${name}` });
    await app.waitText('Are you sure');
    await app.click(YES, { insideModal: true, note: 'Yes' });
    await app.sleep(2.5);
    await searchList(app, name);
    if (app.failed) return;
  }
}


/** True when the Group Name box is on screen and can be typed in. */
async function nameEditable(app: App): Promise<boolean> {
  const box = app.page.locator(`${GROUP_NAME}:visible`).first();
  if (!(await box.count().catch(() => 0))) return false;
  return box.isEditable().catch(() => false);
}

test('A predefined account group cannot be edited → Sundry Debtors, F3, rename, Update → refused, no "Record Updated Successfully", the list still shows Sundry Debtors',
  { tag: ['@TC_CMAS_003', '@p2', '@masters', '@account-group'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_003', createsData: false });
  let notes: () => Promise<Note[]> = async () => [];
  let opened = false;
  let editable = false;
  try {
    await test.step('1. Open Master > Accounts Master > Group', async () => {
      await app.useCompany(COMPANY);
      await openGroupList(app);
    });

    await test.step('2. Type Sundry Debtors in the search box and select the row', async () => {
      await searchList(app, 'Sundry Debtors');
      await app.click(`xpath=${groupRow('Sundry Debtors')}//div[@col-id="name"]`, { note: 'Select Sundry Debtors' });
    });

    await test.step('3-4. Press F3 (or click the Edit icon); note whether the Modify form opens and whether Group Name can be edited', async () => {
      notes = watchNotes(app);
      await app.press('F3', { note: 'F3 (Edit)' });
      await app.sleep(3);
      if (app.failed) return;
      opened = await app.page.getByText('Modify Account Group').first().isVisible().catch(() => false);
      editable = opened && (await nameEditable(app));
      await app.note(`Modify form opened: ${opened}; Group Name editable: ${editable}; messages: ${(await notes()).map((n) => n.text).join(' | ') || '(none)'}`);
      await app.screenshot('TC_CMAS_003_edit');
    });

    await test.step('5-7. If editable, change Group Name to \'Sundry Debtors QA\'; press F10 or click Update; write down the exact message shown', async () => {
      if (editable) {
        await app.fill(GROUP_NAME, RENAMED, { insideModal: true, note: `Group Name ${RENAMED}` });
        await app.press('F10', { note: 'F10 Update' });
        await app.sleep(4);
      }
      if (app.failed) return;
      const said = await notes();
      await app.note(`Message shown: ${said.map((n) => `${n.kind}: ${n.text}`).join(' | ') || '(no toast)'} ${await windowsText(app)}`);
      await app.screenshot('TC_CMAS_003_msg');
      expect(said.filter((n) => /Updated Successfully/i.test(n.text)), "the change is refused: no 'Record Updated Successfully' toast").toEqual([]);
      if (editable) {
        // the change is refused on Update: there is an error / warning (toast or window)
        expect(said.some((n) => n.kind === 'error' || n.kind === 'warning') || /can'?t|cannot|not allowed|pre-?defined/i.test(await windowsText(app)),
          'the change is refused with an error on Update').toBe(true);
      }
    });

    await test.step('8. Press Esc and search the list for \'Sundry Debtors\'', async () => {
      await closeWindow(app);
      await openGroupList(app);
      await searchList(app, 'Sundry Debtors');
      if (app.failed) return;
      expect(await groupCount(app, 'Sundry Debtors'), "the list still shows 'Sundry Debtors' with its original name").toBe(1);
      expect(await groupCount(app, RENAMED), "'Sundry Debtors QA' does not exist").toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      // put a wrongly accepted rename back
      await openGroupList(app);
      await searchList(app, RENAMED);
      if (await groupCount(app, RENAMED)) {
        await app.click(`xpath=${groupRow(RENAMED)}//div[@col-id="name"]`, { note: `Select ${RENAMED}` });
        await app.press('F3');
        await app.waitText('Modify Account Group');
        await app.fill(GROUP_NAME, 'Sundry Debtors', { insideModal: true, note: 'Name back to Sundry Debtors' });
        await app.press('F10', { note: 'F10 Update' });
        await app.sleep(3);
      }
      await os.home(app);
    });
  }
});
