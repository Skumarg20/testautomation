// FE_CR_035: Child rows keep their values when their parent document is switched off and on   (P2)
// Expected: select#ddl502 = Yes and the child rows have their old values (not defaults).   Review: Proper.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2: "QA Chemist" -> QA GST Chemist (COMPANY_MAP); the
//   preconditions (QA Chemist baseline: Sale Challan Yes, 3042 No, 3053 Inclusive, 3054 Don't Ask) are set first and
//   put back after the test.
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';

const CHILD = { 'select#ddl3042': 'No', 'select#ddl3053': 'Inclusive', 'select#ddl3054': "Don't Ask" };

test("Child rows survive parent off/on → QA Chemist → Sale Challan Yes → No → Save → Yes → Save → Indicate if Item Repeated No, Calculation Type Inclusive, Ask Party Don't Ask kept", { tag: ['@FE_CR_035', '@p2', '@control_room'] }, async ({ app }) => {
  test.setTimeout(1_500_000);
  app.meta({ id: 'FE_CR_035', createsData: true });
  await app.useCompany('QA Chemist');
  await s.ensure(app, 'select#ddl502', 'Yes');
  for (const [c, v] of Object.entries(CHILD)) await s.ensure(app, c, v);
  await s.open(app);
  await s.set(app, 'select#ddl502', 'No');
  await ui.escSave(app, 'FE_CR_035_off');
  await s.open(app);
  await s.set(app, 'select#ddl502', 'Yes');
  await ui.escSave(app, 'FE_CR_035_on');
  await s.open(app);
  expect(await s.shown(app, 'select#ddl502'), 'Sale Challan after the two saves').toBe('Yes');
  const now = await s.values(app, Object.keys(CHILD));
  await app.note(`child rows now: ${JSON.stringify(now)}`);
  await app.screenshot('FE_CR_035_children');
  await s.closeNoSave(app);
  expect(now, 'the child rows keep their old values').toEqual(CHILD);
});
