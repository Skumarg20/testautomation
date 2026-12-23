// FE_CR_039: Switching company with an unsaved change does not write it to either company   (P2)
// Expected: Both companies still Auto.   Review: Not Proper -> reviewer's steps (column Q) used.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2: the second company "QA Chemist" is not on login 2 and
//   QA GST Chemist is the first company, so "QA Chemist" -> QA Computer Hardware (COMPANY_MAP QA Chemist=QA Computer
//   Hardware). The switch is the header company switch (qaCompany.switchCompany).
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as qa from '../../lib/qaCompany';

test('Company switch drops an unsaved change → QA GST Chemist → Round off Auto → Upper (no Esc) → switch to QA Chemist → alert? Don\'t Save → QA Chemist Round off Auto → back → QA GST Chemist Round off Auto', { tag: ['@FE_CR_039', '@p2', '@control_room'] }, async ({ app }) => {
  test.setTimeout(1_500_000);
  app.meta({ id: 'FE_CR_039', createsData: false });
  const second = qa.mapCompany('QA Chemist');
  await app.useCompany('QA Chemist');
  const orig2 = await s.current(app, 'select#ddl5097');
  await app.note(`second company ${second}: Round off is ${orig2} before the test`);
  await s.ensure(app, 'select#ddl5097', 'Auto');
  await app.useCompany('QA GST Chemist');
  await s.ensure(app, 'select#ddl5097', 'Auto');
  const w = s.watchSaves(app.page);
  await s.open(app);
  await s.set(app, 'select#ddl5097', 'Upper');
  // switch company from the header without Esc
  let alert = '';
  try {
    await qa.switchCompany(app.page, second, true);
  } catch (e) {
    alert = String((e as Error).message).slice(0, 160);
  }
  if (await s.sawWithin(app, 'Save Changes ?', 2000)) {
    alert += " 'Save Changes ?' shown: Don't Save";
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Don\'t Save"]', { insideModal: true });
    await app.sleep(3);
    await qa.switchCompany(app.page, second, true);
  }
  await app.note(`switch: ${alert || 'no alert'}`);
  await app.useCompany('QA Chemist');
  await s.open(app);
  const v2 = await s.shown(app, 'select#ddl5097');
  await s.closeNoSave(app);
  await app.useCompany('QA GST Chemist');
  await s.open(app);
  const v1 = await s.shown(app, 'select#ddl5097');
  s.seenValue(app, 'select#ddl5097', v1);
  await s.closeNoSave(app);
  w.stop();
  await app.note(`QA GST Chemist ${v1}; ${second} ${v2}; ${s.describeSaves(w.calls)}`);
  // put the second company back by hand when needed (the teardown works in the open company only)
  if (v2 !== orig2) {
    await app.useCompany('QA Chemist');
    await s.restoreUi(app, [['select#ddl5097', orig2]]);
    await app.useCompany('QA GST Chemist');
  }
  expect(v2, `${second}: Round off still Auto`).toBe('Auto');
  expect(v1, 'QA GST Chemist: Round off still Auto').toBe('Auto');
});
