// TC_COTH_143: Shortcut panel lists the navigation and common keys   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Panel: HomeLayoutComponent.openShortcutSetting slides in '.shortKeyMaster .itemControl' (homelayout.component.ts:1378,
// code-kb). The header icon is found by its title / aria-label / tooltip text 'Shortcut' (never recorded).
// Each expected row is checked as: the panel has a row (tr / li / the caption's parent block) holding the caption AND
// its key (spaces around '+' ignored, 'Alt + H' = 'Alt+H').
// Company: QA GST Billing General (os.COMPANY). Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const ICON = 'xpath=(//*[@title="Shortcut" or @title="Shortcuts" or @title="Shortcut Keys" or @aria-label="Shortcut" or @data-original-title="Shortcut" or normalize-space(text())="Shortcut"])[1]';
const PANEL = '.shortKeyMaster .itemControl';

const NAVIGATION: [string, string][] = [['Home/Dashboard', 'Alt+H'], ['Settings', 'Ctrl+H'], ['Calculator', 'Alt+F12']];
const COMMON: [string, string][] = [
  ['Sale Bill', 'Alt+N'], ['Sale Bill List', 'Alt+M'], ['Purchase Bill', 'Alt+P'], ['Ledger List', 'Alt+L'], ['Item List', 'Alt+I'],
  ['Party wise Outstanding', 'Alt+O'], ['Re-Order', 'Ctrl+F1'], ['Receipt', 'Alt+R'], ['Payment', 'Ctrl+F2'],
  ['Cash and Bank Book', 'Alt+B'], ['Sale Bill Challan', 'Alt+C'], ['Stock Issue', 'Alt+K'], ['Stock Receive', 'Alt+U'],
  ['Breakage / Expiry Receive', 'Alt+X'], ['Counter Sale', 'Alt+A'],
];

/** Rows of the panel (each row's text, spaces folded, '+' without spaces). */
async function panelRows(app: App): Promise<string[]> {
  const rows = await app.page.evaluate((sel) => {
    const panel = document.querySelector(sel) as HTMLElement | null;
    if (!panel) return [] as string[];
    const leaves = ([...panel.querySelectorAll('*')] as HTMLElement[]).filter((e) => e.childElementCount === 0 && (e.innerText || '').trim());
    const out = new Set<string>();
    for (const l of leaves) {
      const tr = l.closest('tr, li') as HTMLElement | null;
      const blocks = tr ? [tr] : [l.parentElement, l.parentElement?.parentElement].filter(Boolean) as HTMLElement[];
      for (const row of blocks) out.add((row.innerText || '').replace(/\s+/g, ' ').replace(/\s*\+\s*/g, '+').trim());
    }
    return [...out];
  }, PANEL);
  return rows;
}

const norm = (t: string) => t.toLowerCase().replace(/\s*\/\s*/g, '/').replace(/\s+/g, ' ').trim();
/** A row that holds the caption and its key; a row holding several keys does not count (it is not one row). */
const hasRow = (rows: string[], caption: string, key: string) => rows.some((r) => norm(r).includes(norm(caption))
  && r.toLowerCase().replace(/\s+/g, '').includes(key.toLowerCase())
  && (r.match(/(alt|ctrl)\+/gi) || []).length === 1);

test('Shortcut panel lists the navigation and common keys',
  { tag: ['@TC_COTH_143', '@p3', '@utilities', '@shortcut'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_143', createsData: false });
  let rows: string[] = [];
  let text = '';

  await test.step("1. On the dashboard click the 'Shortcut' icon in the header", async () => {
    await app.useCompany(os.COMPANY);
    await os.home(app);
    await app.click(ICON, { note: "Header icon 'Shortcut'" });
    await app.sleep(2);
    await app.assertVisible(PANEL, { note: 'the shortcut panel is open' });
    text = (await app.page.locator(PANEL).first().innerText()).replace(/\s+/g, ' ');
    rows = await panelRows(app);
    await app.note(`shortcut panel rows: ${JSON.stringify(rows)}`);
    await app.screenshot('TC_COTH_143');
  });

  await test.step('2. Read the NAVIGATION section', async () => {
    expect(text, 'NAVIGATION section').toMatch(/navigation/i);
  });

  await test.step('3. Read the COMMON KEYS section', async () => {
    expect(text, 'COMMON KEYS section').toMatch(/common keys/i);
  });

  await test.step('4. Compare each row with the list in Expected', async () => {
    for (const [c, k] of NAVIGATION) expect(hasRow(rows, c, k), `NAVIGATION: ${c} ${k}`).toBe(true);
    for (const [c, k] of COMMON) expect(hasRow(rows, c, k), `COMMON KEYS: ${c} ${k}`).toBe(true);
  });

  await test.step('5. Close the panel', async () => {
    await app.press('Escape', { note: 'Close the panel' });
    await app.sleep(1);
    await app.click('xpath=//*[contains(@class,"shortKeyMaster")]//*[contains(@class,"itemControlClose") or contains(@class,"itemControlBlackBg")]', { optional: true, note: 'Close (when Esc did not)' });
    await app.sleep(1);
    const open = await app.page.locator(PANEL).first().evaluate((e) => {
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.left < window.innerWidth - 5;
    }).catch(() => false);
    expect(open, 'the shortcut panel is closed').toBe(false);
  });

  await os.home(app);
});
