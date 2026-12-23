// TC_CMAS_106: Salt list used in Sales Promotions allows multi-select with a select-all box   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Company: QA Chemist instead of the sheet's QA Billing General ('any QA test company works'): the Salt master is in use there
// (Salt Master = Yes baseline). Sales Promotions = Yes is set (No in the baseline; the fixture puts it back).
// Test data the script makes itself: two NEW salts QA_Salt_106A_<time> and QA_Salt_106B_<time> (instead of QA_Salt_1/2);
// deleted at the end. The scheme is never saved.
// Selectors: 'Master / Sales Promotions' > 'Scheme Management' > F2 'Create Scheme', Scheme Name box, #ddlSchemeType,
// #ddlSelectionCriteria and F10 'Go To Grid' from masters/TC_CMAS_158 (written from careportal:309430, not run yet);
// #selectAll from the KB (simple-masters-b.md#9). Salt master as in TC_CMAS_103.
// TODO live: the option text 'Salt' of Selection Criteria and whether the Salt list opens on the choice or on F10 (the
// sheet marks both UNVERIFIED); the row check boxes are found as ag-Grid selection boxes of the window's rows.
// Not destructive for the scheme (Esc, not saved); creates and deletes two salts.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Chemist';
const rowX = (name: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[normalize-space()="${name}"]]`;
/** the last open window that lists `name` */
const pickerX = (name: string) => `(//ngb-modal-window[.//div[@role="row"][.//*[normalize-space()="${name}"]]])[last()]`;
const pickRowBox = (name: string) =>
  `xpath=(${pickerX(name)}//div[@role="row"][.//*[normalize-space()="${name}"]]//*[contains(@class,"ag-selection-checkbox") or contains(@class,"ag-checkbox-input") or self::input[@type="checkbox"]])[1]`;

async function home(app: App): Promise<void> {
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

/** Side-menu search (masters/TC_CMAS_124, passed): hover the menu, type, click the full menu path. */
async function menu(app: App, search: string, path: string): Promise<void> {
  await home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true });
  await app.sleep(2);
  await app.click(`xpath=//p[normalize-space()="${path}"]`, { insideModal: true });
  await app.sleep(3);
}

async function saltList(app: App, search?: string): Promise<void> {
  await menu(app, 'Salt', 'Master / Inventory Master / Salt');
  if (search) {
    await app.fill('input[placeholder="Search here.."]', search, { optional: true, note: `Search ${search}` });
    await app.sleep(2.5);
  }
}

async function newSalt(app: App, name: string): Promise<void> {
  await saltList(app);
  await app.press('F2', { note: 'Create salt' });
  await app.sleep(2);
  await app.fill('#txtSaltName', name, { note: `Salt Name ${name}` });
  await app.press('F10', { note: 'Save' });
  await app.waitText('Successfully');
  await app.sleep(2);
  if (await app.page.locator('ngb-modal-window:visible').count()) {
    await app.press('Escape');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
  }
}

/** Ticked state of each row of the picker that lists `anyName`: { name of the row: ticked }. */
async function ticks(app: App, anyName: string): Promise<Record<string, boolean>> {
  return app.page.evaluate((n) => {
    const wins = [...document.querySelectorAll('ngb-modal-window')].filter((w) => (w as HTMLElement).innerText.includes(n));
    const w = wins.pop();
    const out: Record<string, boolean> = {};
    if (!w) return out;
    w.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('.ag-header')) return;
      const txt = [...r.querySelectorAll('[col-id]')].map((c) => ((c as HTMLElement).innerText || '').trim()).filter(Boolean).join(' ');
      if (!txt) return;
      const box = r.querySelector('input[type=checkbox]') as HTMLInputElement | null;
      const on = r.classList.contains('ag-row-selected') || !!(box && box.checked);
      out[txt] = (out[txt] ?? false) || on;
    });
    return out;
  }, anyName).catch(() => ({} as Record<string, boolean>));
}

test('Salt list used in Sales Promotions allows multi-select with a select-all box → Sales Promotions Create → selection by Salt → tick two salts → header #selectAll ticks all → no Status / Action columns → Esc, not saved',
  { tag: ['@TC_CMAS_106', '@p3', '@masters', '@salt', '@scheme'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_106', createsData: true });
  const s1 = os.freshName('QA_Salt_106A');
  const s2 = os.freshName('QA_Salt_106B');
  const hit = (t: Record<string, boolean>, n: string) => Object.entries(t).find(([k]) => k.split(' ').includes(n))?.[1];

  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(COMPANY);   // QA Chemist: see the note at the top
      await app.ensureSetting('Salt Master = Yes');
      await app.setSetting('Sales Promotions = Yes');
      await newSalt(app, s1);
      await newSalt(app, s2);
    });

    await test.step('2. Open Master > Sales Promotions, click Create', async () => {
      await menu(app, 'Sales Prom', 'Master / Sales Promotions');
      await app.waitText('Scheme Management');
      await app.sleep(2);
      await app.press('F2', { note: 'Create' });
      await app.waitText('Create Scheme');
      await app.sleep(2);
    });

    await test.step('3. Choose selection by Salt - the Salt list opens', async () => {
      await app.fill('xpath=//label[contains(normalize-space(.),"Scheme Name")]/following::input[1]', os.freshName('QA_Sch_106'), { note: 'Scheme Name (never saved)' });
      await app.select('#ddlSchemeType', 'Item Free/Discount');
      await app.sleep(1.5);
      await app.select('#ddlSelectionCriteria', 'Salt', { note: 'Selection Criteria: Salt' });
      await app.sleep(2);
      if (!(await os.seen(app, s1))) {
        await app.press('F10', { note: 'Go To Grid (the Salt list opens here when not on the choice)' });
        await app.sleep(2.5);
      }
      await app.waitText(s1, { note: 'the Salt list is open and shows the test salts' });
    });

    await test.step('4. Look at the header row for a select-all checkbox', async () => {
      await app.assertVisible('#selectAll', { note: 'the header has a select-all check box (#selectAll)' });
    });

    await test.step('5. Tick QA_Salt_1 and QA_Salt_2', async () => {
      await app.click(pickRowBox(s1), { insideModal: true, note: `Tick ${s1}` });
      await app.sleep(1);
      await app.click(pickRowBox(s2), { insideModal: true, note: `Tick ${s2}` });
      await app.sleep(1);
      const t = await ticks(app, s1);
      await app.note(`Ticked after two clicks: ${JSON.stringify(t)}`);
      if (!app.failed) {
        expect(hit(t, s1), `${s1} has a check box and is ticked`).toBe(true);
        expect(hit(t, s2), `${s2} is ticked as well (several can be ticked)`).toBe(true);
      }
    });

    await test.step('6. Untick them, then tick the header checkbox', async () => {
      await app.click(pickRowBox(s1), { insideModal: true, note: `Untick ${s1}` });
      await app.sleep(1);
      await app.click(pickRowBox(s2), { insideModal: true, note: `Untick ${s2}` });
      await app.sleep(1);
      const off = await ticks(app, s1);
      if (!app.failed) {
        expect(hit(off, s1), `${s1} unticked`).toBe(false);
        expect(hit(off, s2), `${s2} unticked`).toBe(false);
      }
      await app.click('#selectAll', { insideModal: true, note: 'Tick the header check box' });
      await app.sleep(1.5);
      const all = await ticks(app, s1);
      await app.note(`Ticked after #selectAll: ${JSON.stringify(all)}`);
      if (!app.failed) {
        expect(Object.keys(all).length, 'the picker has rows').toBeGreaterThan(0);
        expect(Object.entries(all).filter(([, v]) => !v).map(([k]) => k), 'the header check box ticks all rows').toEqual([]);
      }
    });

    await test.step('7. Look at the columns', async () => {
      const heads = await app.page.evaluate((n) => {
        const w = [...document.querySelectorAll('ngb-modal-window')].filter((x) => (x as HTMLElement).innerText.includes(n)).pop();
        return w ? [...w.querySelectorAll('.ag-header-cell')].filter((h) => (h as HTMLElement).getClientRects().length)
          .map((h) => ((h as HTMLElement).innerText || '').trim()).filter(Boolean) : [];
      }, s1).catch(() => [] as string[]);
      await app.note(`Picker columns: ${JSON.stringify(heads)}`);
      if (!app.failed) {
        expect(heads.length, 'the picker shows its column headings').toBeGreaterThan(0);
        expect(heads.filter((h) => /^(status|action)$/i.test(h)), 'Status and Action columns are hidden in this picker').toEqual([]);
      }
    });

    await test.step('8. Press Esc and do not save the scheme', async () => {
      for (let i = 0; i < 3; i++) {
        if (!(await app.page.locator('ngb-modal-window:visible').count()) && !(await os.seen(app, 'Create Scheme'))) break;
        await app.press('Escape', { note: 'Esc (nothing saved)' });
        await app.sleep(1.5);
        await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'close', note: 'Close without saving: Yes' });
      }
      await home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await home(app);
      for (const s of [s1, s2]) {
        await saltList(app, s);
        await app.click(`xpath=${rowX(s)}`, { optional: true });
        await app.click(`xpath=${rowX(s)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Clean-up: delete ${s}` });
        await app.click('#btnYes', { optional: true, insideModal: true });
        await app.sleep(2);
      }
      await home(app);
    });
  }
});
