// FE_CR_026: Saving an unrelated setting does not reset a saved value that differs from the trade default   (P1)
// Expected: QA Chemist select#ddl502 stays Yes and the Sale Challan menu stays; QA Computer Hardware select#ddl4342
//   stays No. No setting falls back to its trade default.   Review: Proper.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2: "QA Chemist" is not on login 2 -> QA GST Chemist
//   (COMPANY_MAP QA Chemist=QA GST Chemist, same Chemist trade); Sale Challan = Yes is set first (QA Chemist baseline)
//   and put back before the second company. QA Computer Hardware is on login 2.
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';

test('Unrelated save keeps non-default values → QA Chemist: Sale Challan Yes, menu there → Round off Auto → Lower → Save → Sale Challan still Yes, menu still there → restore Auto → QA Computer Hardware: Item merge in sale No → Round off Lower → Save → still No → restore Auto', { tag: ['@FE_CR_026', '@p1', '@control_room'] }, async ({ app }) => {
  test.setTimeout(1_500_000);
  app.meta({ id: 'FE_CR_026', createsData: true });
  await app.useCompany('QA Chemist');
  const orig502 = await s.current(app, 'select#ddl502');
  await s.ensure(app, 'select#ddl502', 'Yes');
  await s.ensure(app, 'select#ddl5097', 'Auto');
  const menu1 = await s.saleChallanEntries(app);
  await app.note(`Sale menu Challan entries before: ${JSON.stringify(menu1)}`);
  expect(menu1.length, 'the Sale Challan menu is present').toBeGreaterThan(0);
  await s.open(app);
  await s.set(app, 'select#ddl5097', 'Lower');
  await ui.escSave(app, 'FE_CR_026_chemist_refresh');
  await s.open(app);
  expect(await s.shown(app, 'select#ddl502'), 'QA Chemist: Sale Challan stays Yes').toBe('Yes');
  await s.closeNoSave(app);
  const menu2 = await s.saleChallanEntries(app);
  expect(menu2.length, 'QA Chemist: the Sale Challan menu stays').toBeGreaterThan(0);
  await s.restoreUi(app, [['select#ddl5097', 'Auto']]);
  await s.ensure(app, 'select#ddl502', orig502);          // login 2's own value back before leaving the company
  await app.useCompany('QA Computer Hardware');
  await s.ensure(app, 'select#ddl4342', 'No');
  await s.ensure(app, 'select#ddl5097', 'Auto');
  await s.open(app);
  await s.set(app, 'select#ddl5097', 'Lower');
  await ui.escSave(app, 'FE_CR_026_hardware_refresh');
  await s.open(app);
  expect(await s.shown(app, 'select#ddl4342'), 'QA Computer Hardware: Item merge in sale stays No').toBe('No');
  await s.closeNoSave(app);
  await s.restoreUi(app, [['select#ddl5097', 'Auto']]);
});
