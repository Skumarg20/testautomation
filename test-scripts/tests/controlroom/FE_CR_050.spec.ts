// FE_CR_050: Profiler/Save fails (blocked or 5xx): clear error, no half-saved settings, local copy rolled back   (P1)
// Expected: An error message is shown (not 'undefined' and no refresh alert); the sale bill still refuses the future
//   date (local copy rolled back); after reload both settings are still Auto / No - neither is saved.
// Review: Not Proper -> reviewer's steps (column Q) used: "make the save fail" is done by the browser itself (the
//   Playwright route answers POST */Profiler/Save with HTTP 500), then removed ("unblock").
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist).
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';

test('Failed save → QA GST Chemist → block Profiler/Save (500) → Round off Upper + Sale Future Date Billing Yes → Esc → Save → error, no refresh alert → new Sale Bill today+1 refused → unblock, reload → still Auto / No', { tag: ['@FE_CR_050', '@p1', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_050', createsData: false });
  await app.useCompany('QA GST Chemist');
  await s.ensure(app, 'select#ddl5097', 'Auto');
  await s.ensure(app, 'select#ddl4513', 'No');
  await s.open(app);
  const page = app.page;
  let blocked = 0;
  const handler = async (route: import('@playwright/test').Route) => {
    if (route.request().method() !== 'POST') return route.continue();
    blocked++;
    await route.fulfill({ status: 500, contentType: 'application/json', body: '{"Message":"An error has occurred."}' });
  };
  await page.route(/Profiler\/Save/i, handler);
  try {
    await s.set(app, 'select#ddl5097', 'Upper');
    await s.set(app, 'select#ddl4513', 'Yes');
    await app.press('Escape');
    await app.waitText('Save Changes ?');
    await app.click(ui.SAVE_BTN, { insideModal: true });
    const texts: string[] = [];
    for (let i = 0; i < 16; i++) {
      const t = [...(await page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [])),
        ...(await page.locator('.toast-message, .toast-title, [class*="toast"]').allInnerTexts().catch(() => []))]
        .map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
      for (const x of t) if (!texts.includes(x)) texts.push(x);
      await page.waitForTimeout(500);
    }
    await app.screenshot('FE_CR_050_message');
    const msg = texts.join(' | ');
    await app.note(`blocked saves: ${blocked}; shown: ${msg || '(nothing)'}`);
    expect(blocked, 'the save was sent (and failed)').toBeGreaterThan(0);
    expect(msg, 'no refresh alert after a failed save').not.toMatch(/page need to refresh/i);
    expect(msg, "a message is shown and it is not 'undefined'").toMatch(/\w/);
    expect(msg, "the message is not 'undefined'").not.toMatch(/\bundefined\b/i);
    // without reloading: a new Sale Bill with tomorrow's date
    await app.click(ui.OK_BTN, { insideModal: true, optional: true });
    await s.closeNoSave(app);
    await s.saleBillDate(app, s.day(1));
    const refused = await s.sawWithin(app, 'Future Date Billing Not Allowed', 6000);
    await app.screenshot('FE_CR_050_bill');
    await s.home(app);
    expect(refused, 'the sale bill still refuses the future date (local copy rolled back)').toBe(true);
  } finally {
    await page.unroute(/Profiler\/Save/i, handler);
  }
  await app.reload();
  await s.open(app);
  const after = await s.values(app, ['select#ddl5097', 'select#ddl4513']);
  s.seenValue(app, 'select#ddl5097', after['select#ddl5097']);
  s.seenValue(app, 'select#ddl4513', after['select#ddl4513']);
  await s.closeNoSave(app);
  expect(after, 'after reload neither setting is saved').toEqual({ 'select#ddl5097': 'Auto', 'select#ddl4513': 'No' });
});
