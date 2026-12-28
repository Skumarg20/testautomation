// TC_MSTR_155: Create: HSN/SAC Code + HSN/SAC Name, Save   (P2)
// Source: D:\Merged_Test_Cases.xlsx (Tester Priyanka, remark "Cases not correct") + test-cases/library/masters.yaml.
// The sheet's steps are the old Studio recording (use_company / sleep / wait_text lines); the remark says they are not a
// proper case, so the case is written as a QA does it: Master > Inventory Master > HSN/SAC > Create/F2 > HSN/SAC Code +
// HSN/SAC Name > F10 > the code is listed WITH its name; then the clean-up row Delete > Yes removes it.
// Expected (sheet): "Code created and listed" (HSN 99887766 is listed; after Delete it is removed).
// Screens / ids: the passed TC_MSTR_009 (Create HSN/SAC #inphsncode, #btn-Save) and the side-menu path of TC_MSTR_144
// ("Master / Inventory Master / HSN/SAC", "HSN/SAC List"); grid Delete Griddeletetbtn*, "Are you sure you want to delete
// the selected Record?" #btnYes (TC_MSTR_162). HSN/SAC Name box #inphsnname (TC_MSTR_162).
// Test data the script makes itself: a NEW 8-digit code per run (9 + 7 clock digits) instead of the sheet's fixed
// 99887766, so a leftover of an earlier run never makes the save a duplicate; name QA_HSN_155_<code>.
// Company: QA GST Chemist (the sheet's use_company).
// Destructive: creates one HSN code and deletes it again.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA GST Chemist';
const M = 'ngb-modal-window';
const SEARCH = 'input[placeholder="Search here.."]';
const YES = `${M} #btnYes >> visible=true`;
const hsnRow = (code: string) => `//div[@role="row"][.//div[@col-id][normalize-space()="${code}"]]`;
/** An 8-digit HSN code no other run uses: 9 + 7 digits of the clock (seconds). */
const freshHsn = () => `9${String(Math.floor(Date.now() / 1000)).slice(-7)}`;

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
async function waitNote(app: App, read: () => Promise<Note[]>, re: RegExp, ms = 10000): Promise<Note | undefined> {
  for (let t = 0; t <= ms; t += 250) {
    const hit = (await read()).find((n) => re.test(n.text));
    if (hit) return hit;
    await app.page.waitForTimeout(250);
  }
  return undefined;
}

/** Master > Inventory Master > HSN/SAC from the side menu ("HSN/SAC List"), as the passed TC_MSTR_009 / TC_MSTR_144. */
async function openHsnList(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'HSN', { insideModal: true, note: 'Menu search: HSN' });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / HSN/SAC"]', { insideModal: true, note: 'Master > Inventory Master > HSN/SAC' });
  await app.waitText('HSN/SAC List');
  await app.sleep(2);
}

async function searchList(app: App, text: string): Promise<void> {
  await app.fill(SEARCH, text, { note: `Search ${text}` });
  await app.sleep(2.5);
}

const hsnCount = (app: App, code: string) => app.page.locator(`xpath=${hsnRow(code)}`).count();

/** Leave the open window with Esc (answers Yes when it asks to close). */
async function closeWindow(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc' });
  await app.sleep(1.5);
  await app.click(YES, { optional: true, insideModal: true, note: 'Close? Yes (when asked)' });
  await app.sleep(1);
}

/** Delete every row of HSN `code` (Delete, "Are you sure you want to delete the selected Record?" Yes). */
async function deleteHsn(app: App, code: string): Promise<void> {
  await openHsnList(app);
  await searchList(app, code);
  for (let i = 0; i < 3 && (await hsnCount(app, code)); i++) {
    await app.click(`xpath=(${hsnRow(code)}//button[starts-with(@id,"Griddeletetbtn")])[1]`, { note: `Delete HSN ${code}` });
    await app.waitText('Are you sure you want to delete the selected Record?');
    await app.click(YES, { insideModal: true, note: 'Yes' });
    await app.sleep(3);
    await searchList(app, code);
    if (app.failed) return;
  }
}

test('Create HSN/SAC With Code And Name → QA GST Chemist → Master > Inventory Master > HSN/SAC → Create/F2 → HSN/SAC Code, HSN/SAC Name → F10 Save → Code Created And Listed With Its Name → Delete → Yes → Code Removed',
  { tag: ['@TC_MSTR_155', '@p2', '@masters', '@hsn'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_155', createsData: true });
  const code = freshHsn();
  const name = `QA_HSN_155_${code}`;
  let made = false;
  try {
    await test.step('1. Open the company QA GST Chemist', async () => {
      await app.useCompany(COMPANY);
    });

    await test.step('2. Open Master > Inventory Master > HSN/SAC: the "HSN/SAC List" opens', async () => {
      await openHsnList(app);
      if (app.failed) return;
      expect(app.page.url(), 'the HSN/SAC List is the /mstr/hsn screen').toContain('/mstr/hsn');
      await searchList(app, code);
      expect(await hsnCount(app, code), `the new code ${code} is not in the list before the save`).toBe(0);
    });

    let notes: () => Promise<Note[]> = async () => [];
    await test.step(`3. Create/F2: "Create HSN/SAC"; HSN/SAC Code ${code}, HSN/SAC Name ${name}; F10 Save`, async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create HSN/SAC');
      await app.sleep(1.5);
      await app.fill('#inphsncode', code, { insideModal: true, note: `HSN/SAC Code ${code}` });
      await app.fill('#inphsnname', name, { insideModal: true, note: `HSN/SAC Name ${name}` });
      if (app.failed) return;
      notes = watchNotes(app);
      await app.click('#btn-Save', { insideModal: true, note: 'F10 Save' });
      made = true;
      await app.sleep(3);
      if (app.failed) return;
      // live 25-Dec-2026 (anuj, QA GST Chemist): green toast "Record Saved Successfully."
      const said = await waitNote(app, notes, /.+/, 6000);
      await app.note(`Save of HSN ${code}: ${said ? `${said.kind}: ${said.text}` : '(no message)'}`);
      expect((await notes()).filter((n) => n.kind === 'error' || n.kind === 'warning'), 'the save gives no error / warning').toEqual([]);
      const ok = await waitNote(app, notes, /Record Saved Successfully/i, 2000);
      expect(ok?.kind, 'green success toast "Record Saved Successfully."').toBe('success');
      if (await os.seen(app, 'Create HSN/SAC')) await closeWindow(app);
    });

    await test.step('4. Code created and listed: search the code in the HSN/SAC List', async () => {
      await openHsnList(app);
      await searchList(app, code);
      if (app.failed) return;
      await app.screenshot('TC_MSTR_155');
      expect(await hsnCount(app, code), `HSN ${code} is listed once`).toBe(1);
      const rowText = (await app.page.locator(`xpath=${hsnRow(code)}`).first().innerText()).replace(/\s+/g, ' ');
      expect(rowText, `the row of ${code} shows its HSN/SAC Name ${name}`).toContain(name);
    });

    await test.step(`5. Delete on the ${code} row > "Are you sure you want to delete the selected Record?" > Yes: the code is removed`, async () => {
      await deleteHsn(app, code);
      if (app.failed) return;
      made = false;
      expect(await hsnCount(app, code), `HSN ${code} is removed from the list`).toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      if (made) await deleteHsn(app, code);
      await os.home(app);
    });
  }
});
