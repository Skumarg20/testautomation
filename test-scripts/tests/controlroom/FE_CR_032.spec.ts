// FE_CR_032: Changes made on two different tabs in one visit are both saved by one Esc > Save   (P2)
// Expected: Both changes saved (both in changedata), or the app asks to save when the tab is switched; the first change
//   is never silently lost.   Review: Proper.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist).
// Load Pending Challan (ddl3063): the reviewer's 'Automatic' is used when the dropdown offers it; when it does not
//   (seen 22-Dec-2026: only Selection / Not Required), the other offered value 'Not Required' is the change - what
//   is checked (only this setting moves / both changes kept) is the same.
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';

const TAB = (name: string) => `xpath=//a[not(starts-with(@id,"menu"))][normalize-space()="${name}"]`;

test('Two tabs, one save → QA GST Chemist → General: Show Internet Speed Yes → No → Transaction: Load Pending Challan Selection → Automatic → Esc → Save → OK → both kept after the reload → restore', { tag: ['@FE_CR_032', '@p2', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_032', createsData: true });
  await app.useCompany('QA GST Chemist');
  await s.ensure(app, 'select#ddl4193', 'Yes');
  // the Load Pending Challan row (ddl3063, under Sale Challan) is in the Control Room only while Sale Challan (ddl502)
  // is Yes - live 22-Dec-2026 'not in the page' with it off; FE_CR_042 (ddl502 = Yes) found the row with Automatic offered
  await s.ensure(app, 'select#ddl502', 'Yes');
  await s.ensure(app, 'select#ddl3063', 'Selection');
  await s.open(app);
  const w = s.watchSaves(app.page);
  await app.click(TAB('General'));
  await app.sleep(2);
  await s.set(app, 'select#ddl4193', 'No');
  await app.click(TAB('Transaction'));
  await app.sleep(2);
  const askedOnSwitch = await s.sawWithin(app, 'Save Changes ?', 2500);
  await app.note(`alert on the tab switch: ${askedOnSwitch ? 'Save Changes ? shown' : 'none'}`);
  if (askedOnSwitch) {
    await app.click(ui.SAVE_BTN, { insideModal: true });
    await app.click(ui.OK_BTN, { insideModal: true, optional: true });
    await app.sleep(8);
    await s.open(app);
    await app.click(TAB('Transaction'));
    await app.sleep(2);
  }
  // on the Transaction tab Load Pending Challan is in the Sale row's Configure window (live 22-Dec-2026)
  const NEWV = await s.setLoadPendingChallanInSaleWindow(app, 'Automatic', 'Not Required');
  await s.saveSubWindow(app, 'FE_CR_032_refresh');
  await app.sleep(2);
  w.stop();
  await app.note(s.describeSaves(w.calls));
  await s.open(app);
  expect(await s.values(app, ['select#ddl4193', 'select#ddl3063']), 'both changes are kept after the reload').toEqual({ 'select#ddl4193': 'No', 'select#ddl3063': NEWV });
  if (!askedOnSwitch) {
    expect(w.calls.length, 'one POST Profiler/Save').toBe(1);
    expect(w.calls[0].changedata.length, `both changes in changedata (${JSON.stringify(w.calls[0].changedata)})`).toBe(2);
  }
  await s.closeNoSave(app);
  await s.restoreUi(app, [['select#ddl4193', 'Yes'], ['select#ddl3063', 'Selection']]);
});
