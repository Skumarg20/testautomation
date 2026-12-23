// TC_CMAS_056: No. of Cost Centres of a parent group counts its child groups' centres   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (fresh names per run): group QA_CCG_CMAS_056_<time> (QA_CCG_1) with 1 centre
// (QA_CC_1), its child group QA_CCG1a_CMAS_056_<time> (QA_CCG_1a, Under Group = QA_CCG_1) with 2 centres (QA_CC_1a1, QA_CC_1a2).
// Expected values follow from that data: QA_CCG_1 = 1 + 2 = 3, QA_CCG_1a = 2 (sheet, CC-FR-004 / CC-AC-004).
// Data notes: company QA Billing General (sheet). Cost Centre Management = Yes (select#ddl411, QA value No) is set with
// app.ensureSetting and put back by the fixture. Screens from backend/knowledge/accounts.yaml (code-kb, never seen live);
// the 'No. of Cost Centres' column is found by its heading text.
// Destructive: creates 2 groups and 3 centres; all deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const COMPANY = 'QA Billing General';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

/** The cell under the heading 'No. of Cost Centres' in the row that shows `name` (ag-grid by col-id, or an html table); null when not found. */
async function cell(app: App, name: string): Promise<string | null> {
  return app.page.evaluate(([n, src]) => {
    const re = new RegExp(src, 'i');
    const vis = (e: Element) => (e as HTMLElement).offsetParent !== null;
    // ag-grid
    const head = [...document.querySelectorAll('.ag-header-cell')].find((h) => vis(h) && re.test((h as HTMLElement).innerText || ''));
    if (head) {
      const id = head.getAttribute('col-id');
      const row = [...document.querySelectorAll('.ag-row')].find((r) => [...r.querySelectorAll('[col-id]')]
        .some((c) => ((c as HTMLElement).innerText || '').trim() === n));
      const c = row?.querySelector(`[col-id="${id}"]`) as HTMLElement | null;
      if (c) return (c.innerText || '').trim();
    }
    // html table
    for (const t of [...document.querySelectorAll('table')].filter(vis)) {
      const ths = [...t.querySelectorAll('th')];
      const i = ths.findIndex((h) => re.test((h as HTMLElement).innerText || ''));
      if (i < 0) continue;
      const tr = [...t.querySelectorAll('tr')].find((r) => [...r.querySelectorAll('td')].some((td) => ((td as HTMLElement).innerText || '').trim() === n));
      const td = tr?.querySelectorAll('td')[i] as HTMLElement | undefined;
      if (td) return (td.innerText || '').trim();
    }
    return null;
  }, [name, 'No\\.?\\s*of\\s*Cost\\s*Cent(re|er)s'] as [string, string]).catch(() => null);
}

test("No. of Cost Centres of a parent group counts its child groups' centres → QA_CCG_1 (1 centre) with child QA_CCG_1a (2 centres) → Cost Centre Group list → QA_CCG_1 shows 3, QA_CCG_1a shows 2",
  { tag: ['@TC_CMAS_056', '@p3', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_056', createsData: true });
  const g1 = os.freshName('QA_CCG_CMAS_056');
  const g1a = os.freshName('QA_CCG1a_CMAS_056');
  const cc1 = os.freshName('QA_CC1_CMAS_056');
  const cc1a1 = os.freshName('QA_CC1a1_CMAS_056');
  const cc1a2 = os.freshName('QA_CC1a2_CMAS_056');
  let c1: string | null = null;

  try {
    await test.step('1. Log in as an Admin user (all Master rights) and open the company QA Billing General', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Cost Centre Management = Yes');
      await ccMake(app, 'group', g1);
      await ccMake(app, 'group', g1a, g1);
      await ccMake(app, 'centre', cc1, g1);
      await ccMake(app, 'centre', cc1a1, g1a);
      await ccMake(app, 'centre', cc1a2, g1a);
    });

    await test.step('2. Open Master > Accounts Master > Cost Centre > Cost Centre Group (the group list opens)', async () => {
      await ccList(app, 'group');
    });

    await test.step('3. Find the row QA_CCG_1 (expand the tree if needed)', async () => {
      if (!(await ccRows(app, g1))) {
        // a tree: open the collapsed rows (ag-grid group / tree toggles)
        const toggles = app.page.locator('.ag-group-contracted:visible, [aria-expanded="false"]:visible');
        for (let i = 0; i < Math.min(await toggles.count().catch(() => 0), 20); i++) await toggles.nth(0).click().catch(() => undefined);
        await app.sleep(1);
      }
      halt(app);
      expect(await ccRows(app, g1), 'the row QA_CCG_1 is in the list').toBeGreaterThan(0);
    });

    await test.step('4. Read its No. of Cost Centres column', async () => {
      halt(app);
      c1 = await cell(app, g1);
      await app.note(`No. of Cost Centres of ${g1}: ${c1 ?? '(not found)'}`);
      await app.screenshot('TC_CMAS_056_counts');
      expect(c1, 'the No. of Cost Centres column has a value for QA_CCG_1').not.toBeNull();
      expect(os.num(c1), 'QA_CCG_1 shows 3 (its own 1 + 2 of its child group)').toBe(3);
    });

    await test.step('5. Read the No. of Cost Centres of QA_CCG_1a', async () => {
      const c1a = await cell(app, g1a);
      await app.note(`No. of Cost Centres of ${g1a}: ${c1a ?? '(not found)'}`);
      expect(c1a, 'the No. of Cost Centres column has a value for QA_CCG_1a').not.toBeNull();
      expect(os.num(c1a), 'QA_CCG_1a shows 2').toBe(2);
    });
  } finally {
    await app.cleanup(async () => {
      for (const c of [cc1a2, cc1a1, cc1]) await ccRemove(app, 'centre', c);
      await ccRemove(app, 'group', g1a);
      await ccRemove(app, 'group', g1);
      await os.home(app);
    });
  }
});
// ------------------------------------------------------------------------------------------------ local steps (Cost Centre)
// Screens: backend/knowledge/accounts.yaml 'Cost Centre Group / Cost Centre Master' (routes /mstr/costcentregroup and
// /mstr/costcentre, one list component, a Create popup with Name / Description / Under Group / Status; messages
// "Cost Centre name is required!", "Select a Cost Centre Group!"). Popup keys as accounting/TC_CMAS_058 (NOT run yet).

const LAST = '(//ngb-modal-window)[last()]';
const CC_ROW = (n: string) => `//*[@role="row" or self::tr][.//*[normalize-space(text())="${n}"]]`;

/** The Cost Centre Group list (`group`) or the Cost Centre Master list. */
async function ccList(app: App, kind: 'group' | 'centre'): Promise<void> {
  await os.home(app);
  await app.goto(kind === 'group' ? '/mstr/costcentregroup' : '/mstr/costcentre', { note: kind === 'group'
    ? 'Master > Accounts Master > Cost Centre > Cost Centre Group' : 'Master > Accounts Master > Cost Centre > Cost Centre Master' });
  await app.waitText(kind === 'group' ? 'Cost Centre Group' : 'Cost Centre');
  await app.sleep(3);
}

/** Rows of the open list that show `name`. */
async function ccRows(app: App, name: string): Promise<number> {
  return app.page.locator(`xpath=${CC_ROW(name)}`).count().catch(() => 0);
}

/** In the open list: F2 (Create) and fill the popup; `group` goes in Under Group. Returns the save's toasts/windows. */
async function ccCreate(app: App, name: string, group?: string): Promise<string> {
  await app.press('F2', { note: 'F2 (Create)' });
  await app.sleep(2);
  if (!(await app.page.locator(`xpath=${LAST}`).count())) {
    await app.click('xpath=//button[contains(normalize-space(.),"Create")]', { note: 'Create' });
    await app.sleep(2);
  }
  await app.fill(`xpath=${LAST}//*[normalize-space(text())="Name"]/following::input[1]`, name, { insideModal: true, note: `Name ${name}` });
  if (group) await app.select(`xpath=${LAST}//*[normalize-space(text())="Under Group"]/following::select[1]`, group, { insideModal: true, note: `Under Group ${group}` });
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 (Save)' });
  for (let t = 0; t < 32 && !(await toasts()); t++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(1000);
  const said = `${await toasts()} ${(await om.windowsText(app)).replace(/\s+/g, ' ')}`.trim();
  await app.note(`Save of ${name}: ${said}`);
  return said;
}

/** A group (under `parent` when given) or a centre (under `group`), made as test data and checked listed. */
async function ccMake(app: App, kind: 'group' | 'centre', name: string, under?: string): Promise<void> {
  await ccList(app, kind);
  const said = await ccCreate(app, name, under);
  if (app.pendingFailure) throw app.pendingFailure;
  expect(said, `test data ${name} is saved`).toMatch(/success/i);
  await ccList(app, kind);
  expect(await ccRows(app, name), `test data ${name} is listed`).toBeGreaterThan(0);
}

/** In the open list: select the row of `name`, its Delete icon (Action column), Yes. Returns the toasts/windows. */
async function ccDelete(app: App, name: string): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click(`xpath=(${CC_ROW(name)}//*[normalize-space(text())="${name}"])[1]`, { note: `Select ${name}` });
  await app.click(`xpath=(${CC_ROW(name)}//*[self::button or self::a or self::i or self::span][starts-with(@id,"Griddeletetbtn") or contains(@title,"Delete") or contains(@class,"delete")])[1]`,
    { note: 'Delete icon in the Action column' });
  await app.sleep(1.5);
  await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: 'Yes on the confirmation' });
  for (let t = 0; t < 32 && !(await toasts()); t++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(1000);
  return `${await toasts()} ${(await om.windowsText(app)).replace(/\s+/g, ' ')}`.trim();
}

/** Clean-up: delete `name` from its list when it is there. */
async function ccRemove(app: App, kind: 'group' | 'centre', name: string): Promise<void> {
  await ccList(app, kind);
  if (await ccRows(app, name)) await ccDelete(app, name);
}
