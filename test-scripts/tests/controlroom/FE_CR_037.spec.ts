// FE_CR_037: Leaving the Control Room by the menu, the browser Back button or the header without Esc does not save   (P2)
// Expected: No Profiler/Save sent; select#ddl5097 = Auto each time.   Notes: whether the user is warned is noted.
// Review: Not Proper -> reviewer's steps (column Q) used.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist). An alert shown on leaving is noted and
//   answered "Don't Save" (the case is about leaving without saving).
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import type { App } from '../../lib/app';

async function leaveAlert(app: App, how: string, notes: string[]): Promise<void> {
  const asked = await s.sawWithin(app, 'Save Changes ?', 3000);
  notes.push(`${how}: ${asked ? "'Save Changes ?' shown (Don't Save clicked)" : 'no warning'}; url ${new URL(app.page.url()).pathname}`);
  if (asked) await app.click('xpath=//ngb-modal-window//button[normalize-space()="Don\'t Save"]', { insideModal: true });
  await app.sleep(3);
}

async function changeLower(app: App): Promise<void> {
  await s.open(app);
  await s.set(app, 'select#ddl5097', 'Lower');
}

async function readBack(app: App, how: string): Promise<void> {
  await s.open(app);
  const v = await s.shown(app, 'select#ddl5097');
  s.seenValue(app, 'select#ddl5097', v);
  await s.closeNoSave(app);
  expect(v, `Round off after leaving by ${how}`).toBe('Auto');
}

test('Leave without Esc does not save → QA GST Chemist → Round off Auto → Lower → click Sale > Bill menu → reopen: Auto → Lower → browser Back → reopen: Auto → Lower → dashboard/home link → reopen: Auto → no Profiler/Save', { tag: ['@FE_CR_037', '@p2', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_037', createsData: false });
  await app.useCompany('QA GST Chemist');
  await s.ensure(app, 'select#ddl5097', 'Auto');
  const w = s.watchSaves(app.page);
  const notes: string[] = [];
  // 1. a menu entry (Sale > Bill list) instead of Esc
  await changeLower(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]', { note: 'Side menu: Sale' });
  await app.sleep(1.5);
  await app.click('xpath=//a[starts-with(@id,"menu-2-") and @title="Bill"]', { note: 'Sale > Bill (list)' });
  await leaveAlert(app, 'menu Sale > Bill', notes);
  await readBack(app, 'the menu');
  // 2. the browser Back button
  await changeLower(app);
  await app.page.goBack({ waitUntil: 'domcontentloaded' }).catch(() => undefined);
  await leaveAlert(app, 'browser Back', notes);
  await readBack(app, 'the browser Back button');
  // 3. the dashboard / home link
  await changeLower(app);
  // live 22-Dec-2026 the left menu's 'Dashboard' is not an <a> (no <a href=dashboard> / <a>Dashboard</a> in the page):
  // the innermost visible element reading 'Dashboard' in the left menu (left of x=300) is marked and clicked
  const marked = await app.page.evaluate(() => {
    const els = [...document.querySelectorAll('body *')].filter((e) => (e as HTMLElement).innerText?.trim() === 'Dashboard'
      && ![...e.children].some((c) => (c as HTMLElement).innerText?.trim() === 'Dashboard'));
    const hit = els.find((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.left < 300 && r.top > 100; });
    if (hit) (hit as HTMLElement).setAttribute('data-mb-home', '1');
    return hit ? `${hit.tagName}.${(hit as HTMLElement).className}`.slice(0, 80) : '';
  });
  if (!marked) throw new Error('SELECTOR: no Dashboard entry in the left menu');
  await app.click('[data-mb-home="1"]', { note: `Dashboard / home link (left menu ${marked})` });
  await leaveAlert(app, 'dashboard link', notes);
  await readBack(app, 'the dashboard link');
  w.stop();
  await app.note(`leaving: ${notes.join(' | ')}`);
  expect(w.calls.length, `no Profiler/Save sent (${s.describeSaves(w.calls)})`).toBe(0);
});
