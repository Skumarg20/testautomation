/**
 * Steps shared by the User Power specs FE_UP_* (Downloads/TestCases (3).xlsx, sheet "User Power", 14-Dec-2026).
 * Each function is one manual step of the sheet, built from app.* steps (logged), plus raw reads of the page.
 *
 * Screen: Dashboard Settings > User Access & Privileges = /mstr/usermaster (tabs User / Roles). Roles > Create (or a
 * row's Edit) opens the 'Role Configurations' window (UserConfigComponent): Role #txtrolenamep, Description
 * #txtdescription, a left list of side menus (Dashboard, Master, Sale, Purchase, Statutory Report ...), and an
 * ag-Grid of the menu's rows with check boxes #chk-<flag>-<row-index> (flags IsAll = Full, IsAdd = Create, IsEdit,
 * IsView, IsDelete, IsPrint, IsExport, IsCancel); buttons 'F10 Save' (new) / 'F10 Update' (edit) / 'Esc Close' and
 * 'Common Rights' (only for a saved role).
 *
 * Where each selector comes from:
 *  - live-verified 19-Nov-2026 (artifacts/verify/cases/TC_CACC_082.yaml, 58/58 steps): the menu search path to
 *    'User Access', the Roles tab, 'Create', #txtrolenamep, #txtdescription, the left menu item, #chk-IsView-<n>,
 *    the Save/Update button, the role row's Grideditbtn* / Griddeletetbtn* buttons, #btnYes on the delete question;
 *  - e2e_scripts/pages/admin/{user_master_page,role_configuration}.py (live on the garments tenant, Oct-2026): button
 *    names 'F10 Save' / 'F10 Update' / 'Esc Close', toasts 'Role Saved Successfully' / 'Delete Successfully', the
 *    question 'Do you want to delete selected role ?', the predefined-role refusal (live casing), 'the action icons
 *    act on the grid's selected row', the empty name marked ng-invalid;
 *  - code KB (newmarg-webangular20 user.config.component.ts / checkbox.component.ts / user.rights.component.ts):
 *    the flag column ids, Common Rights saved on Esc > Save Changes by POST UserConfiguration/UpdateRoleCommonrightsData,
 *    the role saved by POST UserConfiguration/RoleSave, the role read by GET UserConfiguration/RoleMenuData.
 *  Marked `TODO live` where no source shows the element (Clone button, Common Rights controls, Change Power button,
 *  the 'Save Changes' don't-save button).
 *
 * SAFETY: roles and User Power are per login (tenant), not per company. These helpers only ever create, change or
 * delete roles whose name starts with 'QA_UP_' (assertTestRole); the predefined roles are only opened to read the
 * refusal and every confirmation on them is answered No.
 */
import { expect } from '@playwright/test';
import { App } from './app';
import { installEvalCompat } from './evalCompat';
import { settings } from './config';
import { freshName, watchToasts } from './outstandingSteps';

export const COMPANY = 'QA GST Billing General';
export const COMPANY_2 = 'QA Billing General';

export const MSG = {
  saved: 'Role Saved Successfully',
  deleted: 'Delete Successfully',
  askDelete: 'Do you want to delete selected role',
  predefined: "Sorry, Pre-Defined Roles Can't Be Deletable Or Editable, Clone The Role Instead",
  inUse: "Selected role can't be deletable",
  superAdmin: "Super admin role can't be editable",
  notChanged: 'Permission not changed',
  viewFirst: 'Please remove the Edit permission first, then the View permission',
  saveChanges: 'Save Changes',
} as const;

export const PREDEFINED = ['Admin', 'Manager', 'Operator'];

/** The grid columns (left: the name on the screen; right: the column id in the check box id). */
export const COL = {
  Full: 'IsAll', Create: 'IsAdd', Edit: 'IsEdit', View: 'IsView', Delete: 'IsDelete', Print: 'IsPrint', Export: 'IsExport', Cancel: 'IsCancel',
} as const;
export type Flag = (typeof COL)[keyof typeof COL];
export const FLAGS: Flag[] = Object.values(COL);

const MODAL = 'ngb-modal-window';
const wait = (app: App, ms: number) => app.page.waitForTimeout(ms);

/** XPath string literal for any text (names with ' or "). */
export function xq(s: string): string {
  if (!s.includes('"')) return `"${s}"`;
  if (!s.includes("'")) return `'${s}'`;
  return 'concat(' + s.split('"').map((p) => `"${p}"`).join(`, '"', `) + ')';
}

/** A role name no other run uses: QA_UP_<tag>_<ddHHmmss>. */
export function roleName(tag: string): string {
  return freshName(`QA_UP_${tag}`);
}

/** Never touch a role the test did not make (roles are shared by every company of the login). */
export function assertTestRole(name: string): void {
  if (!name.startsWith('QA_UP_')) throw new Error(`Refused: '${name}' is not a QA_UP_ test role (roles are per login, shared by every company)`);
}

// ------------------------------------------------------------------------------------------------ the role list

/** Settings > User Access & Privileges (/mstr/usermaster): the User tab is shown. */
export async function openUsers(app: App): Promise<void> {
  await app.goto('/mstr/usermaster');
  await app.waitText('Invite User', { timeoutMs: 120000 });
  await app.sleep(3);
}

/** /mstr/usermaster > Roles tab: the role grid (Description column) is shown. */
export async function openRoles(app: App): Promise<void> {
  await openUsers(app);
  await app.clickText('Roles', { exact: true, note: 'Roles tab' });
  await app.waitText('Description');
  await app.sleep(3);
}

export const roleRowX = (name: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[normalize-space()=${xq(name)}]]`;

/** How many rows of the role grid carry exactly this name. */
export async function roleCount(app: App, name: string): Promise<number> {
  return app.page.locator(`xpath=${roleRowX(name)}`).count();
}

/** Click the role's name cell: the row icons act on the grid's SELECTED row (live finding UR-09). */
export async function selectRole(app: App, name: string): Promise<void> {
  await app.click(`xpath=(${roleRowX(name)}//div[normalize-space()=${xq(name)}])[1]`, { note: `Select role ${name}` });
  await app.sleep(1);
}

/** Everything read from GET UserConfiguration/RoleMenuData when the window opened. */
export interface RoleData {
  raw: unknown;
  /** menu rows: key 'menutext#id' -> flags (0/1) and the parent id */
  menus: Record<string, { text: string; id: string; parent: string; flags: Record<string, number> }>;
  /** Common Rights: FieldID -> ActionData[6].action (the stored value) */
  rights: Record<string, string>;
}

/** Walk the RoleMenuData answer: rows with menu flags and Common Rights fields (shape read generically). */
export function parseRoleData(raw: unknown): RoleData {
  const out: RoleData = { raw, menus: {}, rights: {} };
  const seen = new Set<unknown>();
  const walk = (o: unknown) => {
    if (!o || typeof o !== 'object' || seen.has(o)) return;
    seen.add(o);
    if (Array.isArray(o)) { o.forEach(walk); return; }
    const r = o as Record<string, unknown>;
    if ('IsView' in r && ('menutext' in r || 'menulinkid' in r)) {
      const id = String(r.menulinkid ?? r.linkid ?? '');
      const text = String(r.menutext ?? '').trim();
      const flags: Record<string, number> = {};
      for (const f of FLAGS) if (f in r) flags[f] = Number(r[f]) ? 1 : 0;
      out.menus[`${text}#${id}`] = { text, id, parent: String(r.parentlinkid ?? ''), flags };
    }
    if ('FieldID' in r && Array.isArray(r.ActionData)) {
      const a = (r.ActionData as Record<string, unknown>[])[6];
      out.rights[String(r.FieldID)] = String(a?.action ?? '');
    }
    for (const v of Object.values(r)) walk(v);
  };
  walk(raw);
  return out;
}

/** Differences between two snapshots: 'menu Bill#123 IsPrint 0->1', 'right 54 3->1'. */
export function diffRoleData(before: RoleData, after: RoleData): string[] {
  const d: string[] = [];
  for (const k of new Set([...Object.keys(before.menus), ...Object.keys(after.menus)])) {
    const a = before.menus[k]?.flags ?? {};
    const b = after.menus[k]?.flags ?? {};
    for (const f of FLAGS) if ((a[f] ?? 0) !== (b[f] ?? 0)) d.push(`menu ${k} ${f} ${a[f] ?? '-'}->${b[f] ?? '-'}`);
  }
  for (const k of new Set([...Object.keys(before.rights), ...Object.keys(after.rights)])) {
    if ((before.rights[k] ?? '') !== (after.rights[k] ?? '')) d.push(`right ${k} ${before.rights[k] ?? '-'}->${after.rights[k] ?? '-'}`);
  }
  return d;
}

/** The snapshot row of a menu entry (first with that text; `under` = parent text to tell 'Bill' of Sale from others). */
export function menuRow(data: RoleData, text: string, under?: string): RoleData['menus'][string] | undefined {
  const rows = Object.values(data.menus).filter((m) => m.text.toLowerCase() === text.toLowerCase());
  if (!under) return rows[0];
  const parents = Object.values(data.menus).filter((m) => m.text.toLowerCase() === under.toLowerCase()).map((m) => m.id);
  return rows.find((r) => parents.includes(r.parent)) ?? rows[0];
}

/** Children rows (parentlinkid = the row's id) in the snapshot. */
export function childRows(data: RoleData, parentId: string): RoleData['menus'][string][] {
  return Object.values(data.menus).filter((m) => m.parent === parentId);
}

/** Wait for the RoleMenuData answer that the action triggers. */
async function captureRoleData(app: App, action: () => Promise<void>): Promise<RoleData | null> {
  const resp = app.page.waitForResponse((r) => /UserConfiguration\/RoleMenuData/i.test(r.url()) && r.request().method() === 'GET', { timeout: 60000 })
    .catch(() => null);
  await action();
  const r = await resp;
  if (!r) { await app.note('RoleMenuData answer was not seen (snapshot not available)'); return null; }
  const json = await r.json().catch(() => null);
  return json === null ? null : parseRoleData(json);
}

/** Roles > select the row > Edit (Grideditbtn): Role Configurations open; returns the RoleMenuData snapshot. */
export async function editRole(app: App, name: string, opts: { select?: boolean } = {}): Promise<RoleData | null> {
  const data = await captureRoleData(app, async () => {
    if (opts.select !== false) await selectRole(app, name);
    await app.click(`xpath=(${roleRowX(name)}//button[starts-with(@id,"Grideditbtn")])[1]`, { note: `Edit role ${name}` });
  });
  await app.waitText('Role Configurations');
  await app.sleep(2);
  return data;
}

/** Roles > Create: an empty Role Configurations window. Returns the RoleMenuData of the new-role grid (if any). */
export async function newRole(app: App): Promise<RoleData | null> {
  const data = await captureRoleData(app, async () => {
    await app.click('xpath=//button[normalize-space()="Create"][not(ancestor::ngb-modal-window)]', { note: 'Roles > Create (New)' });
  });
  await app.waitText('Role Configurations');
  await app.sleep(2);
  return data;
}

/** Role name and description boxes. */
export async function fillRole(app: App, name: string | null, desc?: string): Promise<void> {
  if (name !== null) await app.fill('#txtrolenamep', name, { insideModal: true, note: `Role name ${name || '(empty)'}` });
  if (desc !== undefined) await app.fill('#txtdescription', desc, { insideModal: true, note: `Description ${desc}` });
}

export async function readNameDesc(app: App): Promise<{ name: string; desc: string }> {
  const m = app.page.locator(`${MODAL}:visible`).last();
  return {
    name: await m.locator('#txtrolenamep').inputValue().catch(() => ''),
    desc: await m.locator('#txtdescription').inputValue().catch(() => ''),
  };
}

/** Left list of the window: show the rows of one side menu (Dashboard, Master, Sale, Statutory Report ...). */
export async function showMenu(app: App, menu: string): Promise<void> {
  // TC_CACC_082 clicked //ngb-modal-window//*[normalize-space()="Statutory Report"]; the page object used role=link
  await app.click(`xpath=(//ngb-modal-window//a[normalize-space()=${xq(menu)}] | //ngb-modal-window//li[normalize-space()=${xq(menu)}])[1]`,
    { insideModal: true, note: `Menu: ${menu}` });
  await app.sleep(2);
}

export interface GridRow { index: number; name: string; flags: Partial<Record<Flag, boolean>> }

/** Every row of the grid shown now: name and the state of each check box it has (no box = flag absent). */
export async function gridRows(app: App): Promise<GridRow[]> {
  return app.page.evaluate((flags) => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length)
      .find((e) => /Role Configurations|User Configurations/i.test((e as HTMLElement).innerText || '')) as HTMLElement | undefined;
    if (!m) return [];
    const by: Record<string, { index: number; name: string; flags: Record<string, boolean> }> = {};
    m.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('.ag-header')) return;
      const i = r.getAttribute('row-index')!;
      by[i] = by[i] || { index: Number(i), name: '', flags: {} };
      const t = ((r as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      if (t && !by[i].name) by[i].name = t;
    });
    m.querySelectorAll('input[id^="chk-"]').forEach((e) => {
      const mm = /^chk-(\w+)-(\d+)$/.exec(e.id);
      if (!mm || !flags.includes(mm[1])) return;
      by[mm[2]] = by[mm[2]] || { index: Number(mm[2]), name: '', flags: {} };
      by[mm[2]].flags[mm[1]] = (e as HTMLInputElement).checked;
    });
    return Object.values(by).sort((a, b) => a.index - b.index);
  }, FLAGS as string[]) as Promise<GridRow[]>;
}

/** The grid row of `row` (exact name first, then a name that starts with it). */
export async function findRow(app: App, row: string): Promise<GridRow> {
  const rows = await gridRows(app);
  if (row === '#first') { if (!rows[0]) throw new Error('The Role Configurations grid has no rows'); return rows[0]; }
  const low = row.toLowerCase();
  const hit = rows.find((r) => r.name.toLowerCase() === low) ?? rows.find((r) => r.name.toLowerCase().startsWith(low))
    ?? rows.find((r) => r.name.toLowerCase().includes(low));
  if (!hit) throw new Error(`No row '${row}' in the Role Configurations grid. Rows: ${rows.map((r) => r.name).join(' | ')}`);
  return hit;
}

/** Flags of one row of the menu shown now. */
export async function rowFlags(app: App, row: string): Promise<Partial<Record<Flag, boolean>>> {
  return (await findRow(app, row)).flags;
}

/** Click the check box of a flag (no matter its state): `#chk-<flag>-<row-index>` of the open window. */
export async function clickFlag(app: App, row: string, flag: Flag): Promise<void> {
  const r = await findRow(app, row);
  if (!(flag in r.flags)) throw new Error(`Row '${row}' has no ${flag} box (it has ${Object.keys(r.flags).join(', ')})`);
  await app.click(`xpath=(//ngb-modal-window//input[@id="chk-${flag}-${r.index}"])[1]`, { insideModal: true, note: `${row}: click ${flag}` });
  await app.sleep(0.8);
}

/** Set a flag of a row to on/off (clicks only when it differs). */
export async function setFlag(app: App, row: string, flag: Flag, on: boolean): Promise<void> {
  const r = await findRow(app, row);
  if (Boolean(r.flags[flag]) !== on) await clickFlag(app, row, flag);
}

/** Watches the save requests from now on (app.watchRequests): RoleSave and UpdateRoleCommonrightsData. */
export async function watchSaves(app: App): Promise<void> {
  await app.watchRequests('UserConfiguration/RoleSave');
  await app.watchRequests('UserConfiguration/UpdateRoleCommonrightsData');
}

/** 'F10 Save' (new role) or 'F10 Update' (existing role); waits for 'Role Saved Successfully'. Returns the toasts. */
export async function saveRole(app: App, opts: { expectSaved?: boolean } = {}): Promise<string> {
  const toasts = watchToasts(app);
  await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save") or contains(normalize-space(),"Update")][not(contains(normalize-space(),"Changes"))])[1]',
    { insideModal: true, note: 'F10 Save / Update' });
  if (opts.expectSaved !== false) await app.waitText(MSG.saved);
  await app.sleep(3);
  return toasts();
}

/** Leave Role Configurations: 'Esc Close' (or Esc); a 'Save Changes' question is answered `answer`. Returns true if it was asked. */
export async function closeRole(app: App, answer: 'No' | 'Yes' = 'No', how: 'esc' | 'button' = 'button'): Promise<boolean> {
  if (how === 'button') await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Close")])[last()]', { insideModal: true, optional: true, note: 'Esc Close' });
  else await app.press('Escape', { note: 'Esc' });
  await app.sleep(1.5);
  const asked = await app.page.locator(`${MODAL} #btnYes:visible`).count() > 0;
  if (asked) {
    // TODO live: the not-save answer of 'Save Changes' is assumed to be #btnNo (code: escHandler confirm == 'quit')
    await app.click(answer === 'Yes' ? `${MODAL} #btnYes >> visible=true` : `${MODAL} #btnNo >> visible=true`, { insideModal: true, note: `Save Changes? ${answer}` });
    await app.sleep(2);
  }
  return asked;
}

/** Roles > select > Delete (Griddeletetbtn) > Yes; waits for 'Delete Successfully'. Only QA_UP_ roles. */
export async function deleteRole(app: App, name: string): Promise<string> {
  assertTestRole(name);
  const toasts = watchToasts(app);
  await selectRole(app, name);
  await app.click(`xpath=(${roleRowX(name)}//button[starts-with(@id,"Griddeletetbtn")])[1]`, { note: `Delete role ${name}` });
  await app.waitText(MSG.askDelete);
  await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, note: 'Yes, delete' });
  await app.sleep(3);
  return toasts();
}

/** Clean-up: delete every listed QA_UP_ role of `names` (rows with that name, several when duplicated). */
export async function removeRoles(app: App, names: string[]): Promise<void> {
  await home(app);
  await openRoles(app);
  for (const n of names) {
    assertTestRole(n);
    for (let i = 0; i < 3 && (await roleCount(app, n)) > 0; i++) {
      await deleteRole(app, n);
      await openRoles(app);
    }
  }
}

/** Create a role: Roles > Create > name, description, rights [menu, row, flag] ticked > F10 Save. */
export async function createRole(app: App, name: string, desc: string, rights: [string, string, Flag][]): Promise<void> {
  assertTestRole(name);
  await openRoles(app);
  await newRole(app);
  await fillRole(app, name, desc);
  for (const [menu, row, flag] of rights) {
    await showMenu(app, menu);
    await setFlag(app, row, flag, true);
  }
  await saveRole(app);
  await openRoles(app);
  expect(await roleCount(app, name), `role ${name} is listed`).toBeGreaterThan(0);
}

/** Open the role, apply the rights (true = on), Update, back on the role list. Returns the snapshot read on opening. */
export async function changeRole(app: App, name: string, rights: [string, string, Flag, boolean][]): Promise<RoleData | null> {
  assertTestRole(name);
  await openRoles(app);
  const snap = await editRole(app, name);
  for (const [menu, row, flag, on] of rights) {
    await showMenu(app, menu);
    await setFlag(app, row, flag, on);
  }
  await saveRole(app);
  await openRoles(app);
  return snap;
}

/** Open the role only to read its RoleMenuData snapshot, then close without saving. */
export async function readRole(app: App, name: string): Promise<RoleData | null> {
  await openRoles(app);
  const snap = await editRole(app, name);
  await closeRole(app, 'No');
  return snap;
}

/** Role Configurations open: read the flags of `row` under `menu`. */
export async function flagsOf(app: App, menu: string, row: string): Promise<Partial<Record<Flag, boolean>>> {
  await showMenu(app, menu);
  return rowFlags(app, row);
}

// ------------------------------------------------------------------------------------------------ Common Rights

/** 'Common Rights' button of the open Role Configurations window. */
export async function openCommonRights(app: App): Promise<void> {
  await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Common Rights")])[1]', { insideModal: true, note: 'Common Rights' });
  await app.waitText('Common Rights');
  await app.sleep(2);
}

/**
 * Mark the control of a Common Right by its label in the top window (data-qaup="1") and say what it is.
 * TODO live: the popup's controls are built from ControlRoomDesignData (fieldtype 1 text, 3 dropdown); no id is known,
 * so the control is found as the first select/input after the label text.
 */
async function markRight(app: App, label: string): Promise<{ tag: string; type: string } | null> {
  return app.page.evaluate((lab) => {
    const norm = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    document.querySelectorAll('[data-qaup]').forEach((e) => e.removeAttribute('data-qaup'));
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop();
    if (!m) return null;
    const all = [...m.querySelectorAll('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && (n.textContent || '').trim()));
    const want = norm(lab);
    const hit = all.find((e) => norm(e.textContent || '') === want) ?? all.find((e) => norm(e.textContent || '').startsWith(want));
    if (!hit) return null;
    let box: Element | null = null;
    for (let p: Element | null = hit, k = 0; p && p !== m && k < 6 && !box; p = p.parentElement, k++) {
      box = p.querySelector('select, input:not([type=hidden]), textarea');
    }
    if (!box) return null;
    box.setAttribute('data-qaup', '1');
    return { tag: box.tagName.toLowerCase(), type: (box as HTMLInputElement).type || '' };
  }, label);
}

/** Value of a Common Right as shown (select: the chosen option's text; box: its value). */
export async function readRight(app: App, label: string): Promise<string> {
  const k = await markRight(app, label);
  if (!k) throw new Error(`Common Right '${label}' not found in the open window`);
  const el = app.page.locator('[data-qaup="1"]');
  return (k.tag === 'select'
    ? await el.evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text ?? '')
    : await el.inputValue()).trim();
}

/** Set a Common Right (select: by option text; box: typed). */
export async function setRight(app: App, label: string, value: string): Promise<void> {
  const k = await markRight(app, label);
  if (!k) throw new Error(`Common Right '${label}' not found in the open window`);
  if (k.tag === 'select') await app.select('[data-qaup="1"]', value, { insideModal: true, note: `${label} = ${value}` });
  else {
    await app.press('Control+a', { target: '[data-qaup="1"]' });
    await app.fill('[data-qaup="1"]', value, { insideModal: true, note: `${label} = ${value}` });
  }
  await app.sleep(1);
}

/**
 * Series Allowed (multi-select picker, SpecializationMasterComponent): tick the first `n` series, or none (n = 0).
 * TODO live: the picker's rows / OK button are not in any source; written as an ag-Grid list with check boxes and
 * an OK/Save button.
 */
export async function setSeries(app: App, label: string, n: number): Promise<string> {
  const k = await markRight(app, label);
  if (!k) throw new Error(`Common Right '${label}' not found in the open window`);
  await app.click('[data-qaup="1"]', { insideModal: true, note: `${label}: open the series list` });
  await app.sleep(2);
  const boxes = app.page.locator(`${MODAL}:visible`).last().locator('[role=row][row-index] input[type=checkbox], [role=row][row-index] .ag-selection-checkbox');
  const total = await boxes.count();
  for (let i = 0; i < total; i++) {
    const want = i < n;
    const b = boxes.nth(i);
    const on = await b.evaluate((e) => (e as HTMLInputElement).checked ?? e.classList.contains('ag-checked') ?? false).catch(() => false);
    if (on !== want) await b.click();
  }
  await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"Save") or contains(normalize-space(),"Done")]',
    { insideModal: true, optional: true, note: 'Close the series list' });
  await app.sleep(1.5);
  return readRight(app, label);
}

/**
 * Esc out of the Common Rights popup. With a change the app asks 'Save Changes': `answer` Yes = save (posts
 * UpdateRoleCommonrightsData), No = don't save. Returns true when the question came.
 */
export async function closeCommonRights(app: App, answer: 'Yes' | 'No' = 'Yes'): Promise<boolean> {
  await app.press('Escape', { note: 'Esc (Common Rights)' });
  await app.sleep(1.5);
  const asked = await app.page.locator(`${MODAL} #btnYes:visible`).count() > 0;
  if (asked) {
    // TODO live: 'don't save' assumed #btnNo (escHandler confirm == 'quit'); Save = #btnYes as in Control Room
    await app.click(answer === 'Yes' ? `${MODAL} #btnYes >> visible=true` : `${MODAL} #btnNo >> visible=true`, { insideModal: true, note: `Save Changes? ${answer}` });
    await app.sleep(3);
  }
  return asked;
}

/** Open the role > Common Rights > read the labels > Esc (no change) > close the role. */
export async function readRights(app: App, name: string, labels: string[]): Promise<{ values: Record<string, string>; snap: RoleData | null }> {
  await openRoles(app);
  const snap = await editRole(app, name);
  await openCommonRights(app);
  const values: Record<string, string> = {};
  for (const l of labels) values[l] = await readRight(app, l);
  await app.note(`Common Rights of ${name}: ${JSON.stringify(values)}`);
  await closeCommonRights(app, 'No');
  await closeRole(app, 'No');
  return { values, snap };
}

/** Open the role > Common Rights > set the values > Esc > Save (> optionally Update the role). */
export async function setRights(app: App, name: string, values: [string, string][], opts: { update?: boolean } = {}): Promise<void> {
  assertTestRole(name);
  await openRoles(app);
  await editRole(app, name);
  await openCommonRights(app);
  for (const [l, v] of values) await setRight(app, l, v);
  expect(await closeCommonRights(app, 'Yes'), "'Save Changes' asked after a Common Rights change").toBe(true);
  if (opts.update) await saveRole(app);
  else await closeRole(app, 'No');
  await openRoles(app);
}

// ------------------------------------------------------------------------------------------------ other

/** Dashboard; any open window closed without saving (Esc, then No on a question). */
export async function home(app: App): Promise<void> {
  const page = app.page;
  for (let i = 0; i < 5 && (await page.locator(`${MODAL}:visible`).count()); i++) {
    if (await page.locator(`${MODAL} #btnNo:visible`).count()) await page.locator(`${MODAL} #btnNo:visible`).last().click().catch(() => undefined);
    else await page.keyboard.press('Escape');
    await wait(app, 800);
  }
  await app.goto('/dashboard');
  await app.sleep(2);
}

/** Text of every visible window and the toasts of the last minute (for refusals and other messages). */
export async function messages(app: App): Promise<string> {
  const win = await app.page.locator(`${MODAL}:visible, .swal2-popup:visible`).allInnerTexts().catch(() => [] as string[]);
  const t = await app.page.evaluate(() => ((window as unknown as { __mbToasts?: { t: string; at: number }[] }).__mbToasts || [])
    .filter((x) => Date.now() - (x.at || 0) < 60000).map((x) => x.t)).catch(() => [] as string[]);
  return [...win, ...t].join(' | ').replace(/\s+/g, ' ');
}

/** User tab > Invite User: the role names offered (select#operatortype); the window is closed, nothing invited. */
export async function inviteRoleOptions(app: App): Promise<string[]> {
  await openUsers(app);
  await app.click('xpath=//button[contains(normalize-space(),"Invite User")]', { note: 'Invite User (only to read the Role list)' });
  await app.sleep(3);
  const opts = (await app.page.locator(`${MODAL} select#operatortype option, ${MODAL} [formcontrolname="operatortype"] option`).allInnerTexts().catch(() => [] as string[]))
    .map((s) => s.trim());
  await app.note(`Invite User > Role offers: ${opts.join(', ')}`);
  await home(app);
  return opts;
}

/** localStorage RoleRight parsed (what every screen reads). */
export async function roleRight(app: App): Promise<unknown> {
  const raw = await app.page.evaluate(() => localStorage.getItem('RoleRight'));
  try { return raw ? JSON.parse(raw) : null; } catch { return raw; }
}

// ------------------------------------------------------------------------------------------------ more

/** A row icon of the role grid: edit (Grideditbtn), delete (Griddeletetbtn), clone (TODO live: id not known). */
export async function clickRowButton(app: App, name: string, which: 'edit' | 'delete' | 'clone', opts: { select?: boolean } = {}): Promise<void> {
  if (opts.select !== false) await selectRole(app, name);
  const btn = which === 'edit' ? 'button[starts-with(@id,"Grideditbtn")]'
    : which === 'delete' ? 'button[starts-with(@id,"Griddeletetbtn")]'
      // TODO live: the Clone icon of the role row; guessed from the Edit/Delete id pattern and its title
      : '*[self::button or self::a][starts-with(@id,"Gridclone") or contains(@title,"Clone") or normalize-space()="Clone"]';
  await app.click(`xpath=(${roleRowX(name)}//${btn})[1]`, { note: `${which} on role ${name}` });
  await app.sleep(2);
}

/** Number of named rows in the role grid (the grid pads itself with empty rows). */
export async function roleTotal(app: App): Promise<number> {
  return app.page.locator('xpath=//div[@role="row"][@row-index][not(ancestor::ngb-modal-window)][not(ancestor::*[contains(@class,"ag-header")])]')
    .evaluateAll((rs) => new Set(rs.filter((r) => ((r as HTMLElement).innerText || '').trim()).map((r) => r.getAttribute('row-index'))).size);
}

/** Menu rows of a snapshot that have any flag on (text#id). */
export function ticked(data: RoleData): string[] {
  return Object.entries(data.menus).filter(([, m]) => Object.values(m.flags).some((v) => v === 1)).map(([k]) => k);
}

/** The menu rows (text#id) a diff touches, and the Common Rights ids it touches. */
export function touched(diff: string[]): { menus: string[]; rights: string[] } {
  const menus = new Set<string>();
  const rights = new Set<string>();
  for (const d of diff) {
    const m = /^menu (.+) Is\w+ /.exec(d);
    if (m) menus.add(m[1]);
    const r = /^right (\S+) /.exec(d);
    if (r) rights.add(r[1]);
  }
  return { menus: [...menus], rights: [...rights] };
}

/** Options offered by a dropdown Common Right. */
export async function rightOptions(app: App, label: string): Promise<string[]> {
  await readRight(app, label);   // marks the control
  return (await app.page.locator('[data-qaup="1"] option').allInnerTexts().catch(() => [] as string[])).map((s) => s.trim()).filter(Boolean);
}

/** Any option of a dropdown Common Right other than the one shown now. */
export async function otherOption(app: App, label: string): Promise<string> {
  const now = await readRight(app, label);
  const other = (await rightOptions(app, label)).find((o) => o.toLowerCase() !== now.toLowerCase());
  if (!other) throw new Error(`Common Right '${label}' offers no other value than '${now}'`);
  return other;
}

/**
 * A second session of the same QA login: a new tab of the signed-in browser with its own App (session B of the
 * two-admin cases). TODO live: MargBooks keeps one tab per login ('app-tab-lock', removed by the fixture's init
 * script on every page of the context); if the app still refuses a second tab, these cases are Blocked.
 */
export async function secondSession(app: App, company: string): Promise<App> {
  const page = await app.page.context().newPage();
  await installEvalCompat(page);
  page.setDefaultTimeout(settings.TIMEOUT);
  const b = new App(page, app.testInfo);
  await b.goto('/dashboard');
  await b.sleep(4);
  await b.useCompany(company, { noBaseline: true });
  return b;
}

/** Close session B (its tab). */
export async function closeSession(b: App): Promise<void> {
  await b.page.close().catch(() => undefined);
}

/** Names in the role grid that start with `prefix` (a QA_UP_ prefix only). */
export async function roleNamesLike(app: App, prefix: string): Promise<string[]> {
  assertTestRole(prefix);
  const cells = app.page.locator(`xpath=//div[@role="row"][not(ancestor::ngb-modal-window)]//div[@col-id][starts-with(normalize-space(),${xq(prefix)})]`);
  return [...new Set((await cells.allInnerTexts()).map((s) => s.trim()))];
}

/** Clean-up: delete every role whose name starts with `prefix` (QA_UP_ prefixes only). */
export async function removeRolesLike(app: App, prefix: string): Promise<void> {
  await home(app);
  await openRoles(app);
  const names = await roleNamesLike(app, prefix);
  if (names.length) await removeRoles(app, names);
}
