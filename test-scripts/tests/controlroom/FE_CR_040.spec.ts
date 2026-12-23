// FE_CR_040: Another open tab keeps the old setting until it is reloaded   (P3)
// Expected: Per the KB: Tab B refuses the future date until it is reloaded; after F5 it accepts it.
// Review: Not Proper -> reviewer's steps (column Q) used. Two tabs of the same login in one browser.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist).
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';

test('Stale tab keeps the old setting → QA GST Chemist → Tab B: new Sale Bill open → Tab A: Sale Future Date Billing No → Yes → Save → OK → Tab B (no reload) today+1 refused → Esc, F5, new bill today+1 accepted → restore No', { tag: ['@FE_CR_040', '@p3', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_040', createsData: false });
  await app.useCompany('QA GST Chemist');
  await s.ensure(app, 'select#ddl4513', 'No');
  const b = await s.secondTab(app);
  // Tab B: Alt+N new Sale Bill, left open
  await b.press('Alt+n', { note: 'Tab B: new Sale Bill' });
  await b.waitText('Party Name');
  await b.sleep(4);
  await b.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Party"]]//*[normalize-space()="×"]', { optional: true, insideModal: true });
  // Tab A: save Yes
  await app.page.bringToFront();
  await s.open(app);
  await s.set(app, 'select#ddl4513', 'Yes');
  await ui.escSave(app, 'FE_CR_040_tabA_saved');
  // Tab B, no reload
  await b.page.bringToFront();
  const tomorrow = s.day(1);
  await b.click(s.DATE);
  await b.press('Control+a', { target: s.DATE });
  await b.fill(s.DATE, tomorrow, { fixedDate: true, note: 'Tab B: bill date today+1' });
  await b.press('Enter', { target: s.DATE });
  const staleRefused = await s.sawWithin(b, 'Future Date Billing Not Allowed', 6000);
  await b.screenshot('FE_CR_040_tabB_stale');
  // Tab B: Esc the bill, F5, new bill, today+1
  await b.press('Escape');
  await b.sleep(1.5);
  await b.click('#btnYes', { optional: true, insideModal: true });
  await b.reload();
  await b.sleep(4);
  await s.saleBillDate(b, tomorrow);
  const freshRefused = await s.sawWithin(b, 'Future Date Billing Not Allowed', 6000);
  await b.screenshot('FE_CR_040_tabB_reloaded');
  await s.home(b);
  await b.page.close();
  await app.note(`Tab B before reload: ${staleRefused ? 'refused' : 'accepted'}; after F5: ${freshRefused ? 'refused' : 'accepted'}`);
  await app.page.bringToFront();
  await s.restoreUi(app, [['select#ddl4513', 'No']]);
  expect(staleRefused, 'Tab B (not reloaded) still refuses the future date').toBe(true);
  expect(freshRefused, 'Tab B after F5 accepts the future date').toBe(false);
});
