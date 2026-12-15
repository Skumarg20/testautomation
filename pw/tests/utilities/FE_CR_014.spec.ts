// FE_CR_014: A setting saved in one company does not change the same setting in another company   (P1)
// Expected: QA Chemist still shows No; QA GST Chemist shows Yes until restored.   Review: Proper.
// Source: Downloads/control room.xlsx (Control Room, reviewed by Preeti 14-Dec-2026: Proper / Not Proper / Issue columns applied)
// Steps: lib/crUi.ts (live facts of the Control Room screen). Not run yet: the MargBooks login was busy.
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';

test('A Control Room setting is per company → QA GST Chemist Sale Future Date Billing No → Yes → Save → switch to QA Chemist → still No → back to QA GST Chemist → Yes → restore No', { tag: ['@FE_CR_014', '@p1', '@utilities', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_014', createsData: true });
  await app.useCompany('QA Chemist');
  await app.ensureSetting('Sale Future Date Billing = No');
  await app.useCompany('QA GST Chemist');
  await app.ensureSetting('Sale Future Date Billing = No');
  await ui.openControlRoom(app);
  await ui.setAndSave(app, 'select#ddl4513', 'Sale Future Date Billing', 'Yes', 'FE_CR_014_saved');
  await app.useCompany('QA Chemist', { noBaseline: true });
  await ui.openControlRoom(app);
  expect(await ui.shown(app.page, 'select#ddl4513'), 'QA Chemist still No').toBe('No');
  await app.useCompany('QA GST Chemist', { noBaseline: true });
  await ui.openControlRoom(app);
  expect(await ui.shown(app.page, 'select#ddl4513'), 'QA GST Chemist Yes until restored').toBe('Yes');
  await ui.setAndSave(app, 'select#ddl4513', 'Sale Future Date Billing', 'No');
});
