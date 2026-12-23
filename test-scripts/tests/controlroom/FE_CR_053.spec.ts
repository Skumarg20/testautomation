// FE_CR_053: A change inside a row's Configure sub-window is saved by Esc > Save and nothing else changes   (P2)
// Expected: The value is Indicate on all three rows (one field 223); other Sale Bill settings unchanged.
// Review: Not Proper -> reviewer's steps (column Q) used.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist). Live 22-Dec-2026 (probe): the Sale Bill
//   row of the Transaction tab is labelled 'Sale' (Configure). "Other Sale Bill settings" = every other field of that
//   window, read before and after.
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';
import type { App } from '../../lib/app';

const TAB = 'xpath=//a[not(starts-with(@id,"menu"))][normalize-space()="Transaction"]';
const ITEM_REP = 'Indicate if Item Repeated in Bill';

async function saleWindow(app: App): Promise<void> {
  await s.open(app);
  await app.click(TAB, { note: 'Transaction tab' });
  await app.sleep(2);
  if (!(await s.openRowConfigure(app, 'Sale'))) throw new Error("the 'Sale' row's Configure window did not open");
  await app.sleep(1.5);
}

// Esc (sub-window) > Save Changes > Save; then the main screen's Esc > Save > OK when it asks. Live 22-Dec-2026 the
// sub-window's Save already saved and closed the Control Room (no second 'Save Changes ?'): the values are then checked
// by reading them back after the reload, which is the test's check anyway.
async function escBoth(app: App, shot: string): Promise<void> {
  const saved = await s.saveSubWindow(app, shot);
  await app.note(`sub-window Esc > Save: ${saved ? "saved through 'Save Changes ?'" : 'the Control Room closed without a second alert'}`);
}

test("Configure sub-window change is saved → QA GST Chemist → Transaction → Sale > Configure → Indicate if Item Repeated in Bill No → Indicate → Esc → Save → Esc → Save → OK → ddl3079/3014/3042 Indicate, other Sale settings unchanged → restore No", { tag: ['@FE_CR_053', '@p2', '@control_room'] }, async ({ app }) => {
  test.setTimeout(1_500_000);
  app.meta({ id: 'FE_CR_053', createsData: true });
  await app.useCompany('QA GST Chemist');
  await s.ensure(app, 'select#ddl3079', 'No');
  await saleWindow(app);
  const before = (await s.windowFields(app)).fields.map((f) => `${f.label}=${f.value}`);
  const f = await s.windowField(app, ITEM_REP);
  await app.select(f.css, 'Indicate', { insideModal: true, note: `${ITEM_REP} = Indicate` });
  await app.sleep(1);
  ui.changedInUi(app, 'ddl3079', 'Indicate');
  await escBoth(app, 'FE_CR_053_saved');
  await s.open(app);
  const rows = await s.values(app, ['select#ddl3079', 'select#ddl3014', 'select#ddl3042']);
  await s.closeNoSave(app);
  await saleWindow(app);
  const after = (await s.windowFields(app)).fields.map((x) => `${x.label}=${x.value}`);
  await s.closeWindow(app);
  await s.closeNoSave(app);
  const others = (l: string[]) => l.filter((x) => !x.toLowerCase().includes('item repeated'));
  await app.note(`rows: ${JSON.stringify(rows)}; Sale window before ${JSON.stringify(before)}; after ${JSON.stringify(after)}`);
  // Restore in the sub-window, Esc > Save there, then the main screen
  await saleWindow(app);
  const g = await s.windowField(app, ITEM_REP);
  if (g.value !== 'No') {
    await app.select(g.css, 'No', { insideModal: true, note: `${ITEM_REP} = No (restore)` });
    ui.changedInUi(app, 'ddl3079', 'No');
    await escBoth(app, 'FE_CR_053_restored');
  } else {
    await s.closeWindow(app);
    await s.closeNoSave(app);
  }
  expect(rows, 'Indicate on all three rows (one field 223)').toEqual({ 'select#ddl3079': 'Indicate', 'select#ddl3014': 'Indicate', 'select#ddl3042': 'Indicate' });
  expect(others(after), 'other Sale Bill settings unchanged').toEqual(others(before));
});
