// FE_CR_049: Screen settings popup in a stale tab does not revert a Control Room change saved in another tab   (P2)
// Expected: select#ddl4513 stays Yes and select#ddl5097 = Upper.   Review: Not Proper -> reviewer's steps (column Q).
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist), two tabs of the same login (the sheet says
//   so). The Sale Bill settings (gear) popup is changed with app.formSetting (closing the popup saves).
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';

test('Stale popup does not revert another tab → QA GST Chemist → Tab A: Sale Bill open → Tab B: Sale Future Date Billing Yes → Save → Tab A (no reload): Sale Bill gear: Round off Upper → close → Tab B F5: Future Date Yes, Round off Upper → restore', { tag: ['@FE_CR_049', '@p2', '@control_room'] }, async ({ app }) => {
  test.setTimeout(1_500_000);
  app.meta({ id: 'FE_CR_049', createsData: true });
  await app.useCompany('QA GST Chemist');
  await s.ensure(app, 'select#ddl4513', 'No');
  await s.ensure(app, 'select#ddl5097', 'Auto');
  // Tab A (this tab): Alt+N Sale Bill, left open
  await s.home(app);
  await app.press('Alt+n', { note: 'Tab A: new Sale Bill' });
  await app.waitText('Party Name');
  await app.sleep(4);
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Party"]]//*[normalize-space()="×"]', { optional: true, insideModal: true });
  // Tab B: Control Room, Sale Future Date Billing = Yes, saved
  const b = await s.secondTab(app);
  await s.open(b);
  await b.select('select#ddl4513', 'Yes', { note: 'Tab B: Sale Future Date Billing = Yes' });
  s.seenValue(app, 'select#ddl4513', 'Yes');
  await ui.escSave(b, 'FE_CR_049_tabB_saved');
  // Tab A (no reload): Sale Bill settings popup, Round off Upper; closing it saves
  await app.page.bringToFront();
  await app.formSetting('Round off Required in Sale? = Upper');
  s.seenValue(app, 'select#ddl5097', 'Upper');
  await app.screenshot('FE_CR_049_tabA_popup');
  // Tab B: F5, Control Room, read both
  await b.page.bringToFront();
  await b.reload();
  await b.sleep(4);
  await s.open(b);
  const got = await s.values(b, ['select#ddl4513', 'select#ddl5097']);
  await b.screenshot('FE_CR_049_tabB_after');
  await s.closeNoSave(b);
  await b.page.close();
  await app.page.bringToFront();
  s.seenValue(app, 'select#ddl4513', got['select#ddl4513']);
  s.seenValue(app, 'select#ddl5097', got['select#ddl5097']);
  await app.note(`Tab B after F5: ${JSON.stringify(got)}`);
  await s.home(app);
  await s.restoreUi(app, [['select#ddl4513', 'No'], ['select#ddl5097', 'Auto']]);
  expect(got, 'Future Date stays Yes and Round off is Upper').toEqual({ 'select#ddl4513': 'Yes', 'select#ddl5097': 'Upper' });
});
