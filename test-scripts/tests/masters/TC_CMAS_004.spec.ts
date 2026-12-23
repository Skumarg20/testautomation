// TC_CMAS_004: Account Group duplicate check on the server ignores letter case only as SQL collation allows   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) used fixed names and guessed boxes.
// Screens / ids: backend/knowledge/e2e_specs/ledger-master-crud.md (live 2026-10-08): #txtGroupName, Under Group
// typeahead #drpAccountGroup, #btn-Save; "Same name in lower case: same warning (case-blind)", warning text seen live
// "Account Group Name Already Exists !" (the sheet: 'Account group name already exists !'; matched without letter case).
// Test data the script makes itself: group QA_Grp_A_<ddHHmmss> under Indirect Expenses (the sheet's QA_Grp_A); the
// lower-case attempt is qa_grp_a_<ddHHmmss>. Clean-up deletes them.
// Destructive: creates one account group in QA Billing General and deletes it again.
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


test('Account Group duplicate check on the server ignores letter case only as SQL collation allows → lower-case twin of an existing group → "Account group name already exists !", not saved, one group listed',
  { tag: ['@TC_CMAS_004', '@p3', '@masters', '@account-group'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_004', createsData: true });
  const group = `QA_Grp_A_${stamp()}`;
  const lower = group.toLowerCase();
  let notes: () => Promise<Note[]> = async () => [];
  try {
    await test.step('1. Open Master > Accounts Master > Group (window \'Account Group List\' opens)', async () => {
      await app.useCompany(COMPANY);
      await createGroup(app, group);      // precondition: user group QA_Grp_A under Indirect Expenses (made now)
      await openGroupList(app);
    });

    await test.step('2. Press F2 (or click Create); the \'Create Account Group\' form opens with Group Name and Under Group', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Account Group');
      await app.sleep(1.5);
    });

    await test.step('3-5. In Group Name type the group name in lower case; in Under Group pick \'Indirect Expenses\'; press F10 or click Save', async () => {
      await app.fill(GROUP_NAME, lower, { insideModal: true, note: `Group Name ${lower}` });
      await pickUnderGroup(app, 'Indirect', 'Indirect Expenses');
      if (app.failed) return;
      notes = watchNotes(app);
      await app.press('F10', { note: 'F10 Save' });
      await app.sleep(1);
    });

    await test.step('6. Read the message', async () => {
      if (app.failed) return;
      const hit = await waitNote(app, notes, /Account group name already exists/i, 8000);
      const inWindow = /Account group name already exists/i.test(await windowsText(app));
      expect(Boolean(hit) || inWindow, "message 'Account group name already exists !'").toBe(true);
      await app.page.waitForTimeout(2000);
      expect((await notes()).filter((n) => /Saved Successfully/i.test(n.text)), "no 'Record Saved Successfully' toast").toEqual([]);
    });

    await test.step('7. Press Esc and search the list for \'qa_grp\'', async () => {
      await closeWindow(app);
      await openGroupList(app);
      await searchList(app, lower);
      if (app.failed) return;
      expect(await groupCount(app, group), 'only one QA_Grp_A is listed').toBe(1);
      expect(await groupCount(app, lower), 'no lower-case twin is listed').toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteGroup(app, lower);
      await deleteGroup(app, group);
      await os.home(app);
    });
  }
});
