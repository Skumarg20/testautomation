// FE_CR_051: Save while offline: the user is told and nothing is saved   (P2)
// Expected: The offline overlay or an error appears; after reconnect and reload select#ddl5097 is still Auto.
// Review: Not Proper -> reviewer's steps (column Q) used. Network off/on = the browser context's offline mode.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist).
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';

test('Offline save → QA GST Chemist → Round off Auto → Upper → network off → Esc → Save → offline overlay / error → network on → reload → still Auto', { tag: ['@FE_CR_051', '@p2', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_051', createsData: false });
  await app.useCompany('QA GST Chemist');
  await s.ensure(app, 'select#ddl5097', 'Auto');
  await s.open(app);
  await s.set(app, 'select#ddl5097', 'Upper');
  const ctx = app.page.context();
  const texts: string[] = [];
  await ctx.setOffline(true);
  try {
    await app.page.keyboard.press('Escape');
    // live 22-Dec-2026 the 'Save Changes ?' alert came later than 1.5 s and Save was never clicked: wait for it
    const asked = await s.sawWithin(app, 'Save Changes ?', 8000);
    // the first 'Save' button in a modal is not always the alert's (live 22-Dec-2026 .first() timed out): the visible one
    const save = app.page.locator(`${ui.SAVE_BTN} >> visible=true`).last();
    let clicked = false;
    if (asked) clicked = await save.click({ timeout: 8000 }).then(() => true, () => false);
    await app.note(`offline: 'Save Changes ?' ${asked ? 'shown' : 'not shown'}; Save ${clicked ? 'clicked' : 'not clicked'}`);
    if (asked) expect(clicked, "Save clicked on 'Save Changes ?' while offline").toBe(true);
    const banner = /offline|internet|network|connection|went wrong|failed|error/i;
    for (let i = 0; i < 30; i++) {
      const body = ((await app.page.locator('body').innerText().catch(() => '')) || '').split('\n').map((x) => x.trim()).filter((x) => x && banner.test(x));
      const t = [...(await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [])),
        ...(await app.page.locator('.toast-message, .toast-title, [class*="toast"], [class*="offline" i]').allInnerTexts().catch(() => [])),
        ...body]
        .map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
      for (const x of t) if (!texts.includes(x)) texts.push(x);
      await app.page.waitForTimeout(500);
    }
    await app.page.screenshot({ path: `${app.outDir}/FE_CR_051_offline.png` }).catch(() => undefined);
  } finally {
    await ctx.setOffline(false);
  }
  await app.note(`offline: shown ${JSON.stringify(texts.slice(0, 8))}`);
  await app.sleep(3);
  await app.reload();
  await app.sleep(4);
  await s.open(app);
  const v = await s.shown(app, 'select#ddl5097');
  s.seenValue(app, 'select#ddl5097', v);
  await s.closeNoSave(app);
  expect(texts.join(' | '), 'the offline overlay or an error is shown').toMatch(/offline|internet|network|connection|error|failed|went wrong/i);
  expect(v, 'Round off after reconnect and reload').toBe('Auto');
});
