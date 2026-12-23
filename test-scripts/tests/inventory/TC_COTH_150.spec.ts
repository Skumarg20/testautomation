// TC_COTH_150: Alt+X opens Breakage / Expiry Receive   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Companies: QA Chemist, then QA Pharma Distribution (sheet: "repeat in QA Pharma Distribution").
// Shortcut: careportal:304692 'Marg Books Shortcut Keys'. The screen title is matched as "Breakage / Expiry Receive" or the
// menu's short form "Brk/Exp Receive" (purchase menu writes "Brk/Exp Issue"): QUESTION: the exact title is not in the KB.
// Destructive: no (the entry is left unsaved).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const TITLE = /Breakage\s*\/?\s*Expiry\s*Receive|Brk\s*\/?\s*Exp\.?\s*Receive/i;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Alt+X opens Breakage / Expiry Receive → QA Chemist and QA Pharma Distribution: dashboard, no field focused → Alt+X → Breakage / Expiry Receive opens → Esc',
  { tag: ['@TC_COTH_150', '@p3', '@inventory', '@shortcut'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_150', createsData: false });

  for (const company of ['QA Chemist', 'QA Pharma Distribution']) {
    await test.step(`Company: ${company}`, async () => {
      await app.useCompany(company);
    });
    await test.step(`1. Open the dashboard (Alt+H) [${company}]`, async () => { await os.home(app); });
    await test.step(`2. Click an empty area of the dashboard so no field has focus [${company}]`, async () => {
      await app.page.evaluate(() => { const e = document.activeElement as HTMLElement | null; if (e && /INPUT|TEXTAREA|SELECT/.test(e.tagName)) e.blur(); });
      await app.page.mouse.click(5, Math.round((app.page.viewportSize()?.height ?? 800) - 5));
      expect(await app.page.evaluate(() => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')), 'no field has focus').toBe(false);
    });
    await test.step(`3. Press Alt+X [${company}]`, async () => {
      await app.press('Alt+x', { note: 'Alt+X' });
      await app.sleep(3);
    });
    await test.step(`4. Read the title of the screen that opens (expect Breakage / Expiry Receive) [${company}]`, async () => {
      await app.waitText('Receive');
      await app.screenshot(`TC_COTH_150_${company.replace(/\W+/g, '_')}`);
      halt(app);
      expect(await app.page.getByText(TITLE).first().isVisible().catch(() => false), 'Breakage / Expiry Receive screen opens').toBe(true);
    });
    await test.step(`5. Press Esc to close it and return to the dashboard [${company}]`, async () => {
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(1.5);
      await os.home(app);
    });
  }
});
