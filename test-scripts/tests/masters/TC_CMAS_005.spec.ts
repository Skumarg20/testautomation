// TC_CMAS_005: Account Group list shows a tree with Expand/Collapse All and search   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) checked page text only (a hidden-but-present row or a word in the
// search box would pass it); this one reads the tree rows.
// Screens / ids: backend/knowledge/e2e_specs/ledger-master-crud.md (live 2026-10-08): "Account Group List", "- Collapse All",
// searchbox, tree grid with name column col-id="name"; a search shows the match with its chain of parent groups.
// Tree levels are read from ag-Grid's row classes (ag-row-level-N): level 0 = top-level group.
// Test data: the default group tree (Sundry Debtors, Sundry Creditors, Indirect Expenses). Nothing is changed.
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


/** The drawn tree rows: name and level. */
async function treeRows(app: App): Promise<{ name: string; level: number }[]> {
  return (await app.page.evaluate(() => [...document.querySelectorAll('.ag-center-cols-container [role=row][row-index]')]
    .filter((r) => (r as HTMLElement).offsetParent !== null)
    .map((r) => ({
      name: ((r.querySelector('[col-id="name"]') as HTMLElement | null)?.innerText || '').trim(),
      level: Number((/ag-row-level-(\d+)/.exec(String(r.className)) || [])[1] ?? -1),
    }))).catch(() => [])) as { name: string; level: number }[];
}
const shown = async (app: App, name: string) => (await treeRows(app)).some((r) => r.name === name);

test('Account Group list shows a tree with Expand/Collapse All and search → Collapse All folds children, Expand All shows them, "Sundry" search keeps the Sundry groups and parents, clearing brings the full tree back',
  { tag: ['@TC_CMAS_005', '@p3', '@masters', '@account-group'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_005', createsData: false });

  await test.step('1. Open Master > Accounts Master > Group (window \'Account Group List\')', async () => {
    await app.useCompany(COMPANY);
    await openGroupList(app);
  });

  await test.step('2. Look at the tree: parents with indented child groups', async () => {
    const rows = await treeRows(app);
    expect(rows.some((r) => r.level === 0), 'parents (top-level groups) are shown').toBe(true);
    expect(rows.some((r) => r.level > 0), 'child groups are shown indented under them').toBe(true);
  });

  await test.step('3-4. Click Collapse All; look at the tree', async () => {
    await app.click('xpath=(//*[self::button or self::a or self::span][contains(normalize-space(),"Collapse All")])[1]', { note: 'Collapse All' });
    await app.sleep(2);
    const rows = await treeRows(app);
    expect(rows.length, 'top-level groups are visible').toBeGreaterThan(0);
    expect(rows.filter((r) => r.level !== 0), 'after Collapse All only top-level groups are visible').toEqual([]);
    expect(await shown(app, 'Sundry Debtors'), 'children such as Sundry Debtors are folded').toBe(false);
  });

  await test.step('5. Click Expand All', async () => {
    await app.click('xpath=(//*[self::button or self::a or self::span][contains(normalize-space(),"Expand All")])[1]', { note: 'Expand All' });
    await app.sleep(2);
    const rows = await treeRows(app);
    expect(rows.some((r) => r.level > 0), 'after Expand All the child groups are visible again').toBe(true);
    expect(await shown(app, 'Sundry Debtors'), 'Sundry Debtors is visible again').toBe(true);
  });

  await test.step('6. Click the search box and type: Sundry', async () => {
    await searchList(app, 'Sundry');
    const rows = await treeRows(app);
    expect(await shown(app, 'Sundry Debtors'), 'Sundry Debtors remains').toBe(true);
    expect(await shown(app, 'Sundry Creditors'), 'Sundry Creditors remains').toBe(true);
    expect(await shown(app, 'Indirect Expenses'), 'a non-matching group (Indirect Expenses) is gone').toBe(false);
    // only matching groups and their parents: every row that does not match is a parent of a matching row (a lower level)
    const deepest = Math.max(...rows.filter((r) => /Sundry/i.test(r.name)).map((r) => r.level));
    expect(rows.filter((r) => !/Sundry/i.test(r.name) && r.level >= deepest), 'only matching groups and their parents remain').toEqual([]);
  });

  await test.step('7. Clear the search box', async () => {
    await app.fill(SEARCH, '', { note: 'Clear the search box' });
    await app.sleep(2.5);
    expect(await shown(app, 'Indirect Expenses'), 'clearing the search brings back the full tree (Indirect Expenses)').toBe(true);
    expect(await shown(app, 'Sundry Debtors'), '...and Sundry Debtors').toBe(true);
  });

  await os.home(app);
});
