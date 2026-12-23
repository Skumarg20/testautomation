// TC_CMAS_002: Account Group name longer than 40 characters is cut at 40   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) used one fixed name (a second run met the first run's group) and
// did not reopen the group.
// Screens / ids: backend/knowledge/e2e_specs/ledger-master-crud.md (live 2026-10-08): #txtGroupName, Under Group
// typeahead #drpAccountGroup, #btn-Save, toast "Record Saved Successfully.", heading "Modify Account Group" on Edit/F3,
// tree name column col-id="name". Group Name maxLength 40: KB simple-masters-a.md (sheet refs).
// Test data the script makes itself: a 45-character name per run, QA_Long_Group_<ddHHmmss>_ABCDEFGHIJKLMNOPQRSTUV (the
// sheet's QA_Long_Group_Name_ABCDEFGHIJKLMNOPQRSTUVWXYZ); the first 40 characters are what must be kept. The name is
// typed key by key, so the field's maxlength decides what is kept. The group is deleted at the end.
// Destructive: creates one account group under Indirect Expenses in QA Billing General and deletes it again.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';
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


test('Account Group name longer than 40 characters is cut at 40 → type 45 characters → the field keeps 40, "Record Saved Successfully", reopened name has exactly 40 characters',
  { tag: ['@TC_CMAS_002', '@p3', '@masters', '@account-group'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_002', createsData: true });
  const typed = `QA_Long_Group_${stamp()}_ABCDEFGHIJKLMNOPQRSTUV`;   // 45 characters
  const kept = typed.slice(0, 40);
  let reopenNotes: () => Promise<Note[]> = async () => [];
  try {
    await test.step('1. Open Master > Accounts Master > Group (window \'Account Group List\' opens)', async () => {
      expect(typed.length, 'the text typed has 45 characters').toBe(45);
      await app.useCompany(COMPANY);
      await openGroupList(app);
    });

    await test.step('2. Press F2 (or click Create); the \'Create Account Group\' form opens with Group Name and Under Group', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Account Group');
      await app.sleep(1.5);
    });

    await test.step('3-4. In Group Name type the 45-character text; count the characters left in the field', async () => {
      await app.fill(GROUP_NAME, typed, { insideModal: true, note: `Group Name (45 characters) ${typed}` });
      if (app.failed) return;
      const now = await app.page.locator(GROUP_NAME).first().inputValue();
      expect(now.length, 'Group Name stops accepting characters after 40').toBe(40);
      expect(now, 'it shows the first 40 characters').toBe(kept);
    });

    await test.step('5-6. In Under Group pick \'Indirect Expenses\'; press F10 or click Save', async () => {
      await pickUnderGroup(app, 'Indirect', 'Indirect Expenses');
      if (app.failed) return;
      const notes = watchNotes(app);
      await app.press('F10', { note: 'F10 Save' });
      if (app.failed) return;
      expect(await waitNote(app, notes, /Record Saved Successfully/i), "'Record Saved Successfully' toast").toBeTruthy();
      await closeWindow(app);
    });

    await test.step('7. In the Account Group List search box type QA_Long, select the group and press F3', async () => {
      await openGroupList(app);
      await searchList(app, kept.slice(0, 22));     // QA_Long_Group_<ddHHmmss>: this run's group only
      await app.click(`xpath=${groupRow(kept)}//div[@col-id="name"]`, { note: 'Select the group' });
      reopenNotes = watchNotes(app);
      await app.press('F3', { note: 'F3 (Edit)' });
      await app.waitText('Modify Account Group');
      await app.sleep(1.5);
    });

    await test.step('8. Read Group Name', async () => {
      if (app.failed) return;
      const name = await app.page.locator(GROUP_NAME).first().inputValue();
      expect(name.length, 'on reopen the name has exactly 40 characters').toBe(40);
      expect(name, 'it is the name kept at the save').toBe(kept);
      expect((await reopenNotes()).filter((n) => n.kind === 'error' || n.kind === 'warning'), 'no error is shown').toEqual([]);
      await closeWindow(app);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteGroup(app, kept);
      await os.home(app);
    });
  }
});
