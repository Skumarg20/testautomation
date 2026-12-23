// TC_GARM_008: Barcode Management Configure window shows Barcode Required, Numbering Style, Pattern Start From, Default Value Pick   (P3)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: lib/crUi.ts (Settings gear > 'Dashboard Setting' > Control Room Configure > Search, live 14-Dec-2026); the row's
// Configure button as lib/controlRoom.ts openRowConfigure finds it; a field = the first select / input after its label.
// Barcode Management is a ONE-WAY setting: its Configure window is only opened and READ (nothing is selected or typed),
// closed with Esc and never saved.
// Company: QA Garment (business type 8), opened without the baseline put-back (the sheet's value 'Parameter wise' is that
// of a fresh garment company; QA Garment may have been changed by other tests). 'Pattern Start From' is shown as an
// example (11110000) in the sheet: the test asserts the row is there and holds a number.
// Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Page } from '@playwright/test';
import * as crUi from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';

const CONFIGURE = "xpath=//div[contains(@class,'row')][./div[normalize-space()='Barcode Management']]//button[normalize-space()='Configure']";
const WIN = '(//ngb-modal-window)[last()]';
const ROWS = ['Name Of Barcode', 'Barcode Required', 'Barcode Numbering Style', 'Pattern Start From', 'Default Value Pick',
  'BarCode Generate', 'BarCode Length', 'Barcode Duplicate allowed?', 'Require Barcode Print in Purchase?'];
/** The label, case and spaces ignored (the live list writes 'BarCode' and 'Barcode'). */
const rx = (l: string) => new RegExp(l.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s*'), 'i');
const lower = (s: string) => `translate(normalize-space(text()),"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz")="${s.toLowerCase()}"`;
const fieldX = (l: string) => `xpath=${WIN}//*[${lower(l)}]/following::*[self::select or self::input][not(@type="hidden")][1]`;

async function valueOf(page: Page, sel: string): Promise<string> {
  return page.locator(sel).first().evaluate((e) => {
    if (e.tagName === 'SELECT') { const s = e as HTMLSelectElement; return s.options[s.selectedIndex] ? s.options[s.selectedIndex].text.trim() : ''; }
    return String((e as HTMLInputElement).value ?? '').trim();
  });
}

test('Barcode Management Configure window shows Barcode Required, Numbering Style, Pattern Start From, Default Value Pick',
  { tag: ['@TC_GARM_008', '@p3', '@company', '@settings', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_008', createsData: false });
  const page = app.page;

  await test.step("1. Log in and open the company named in 'Before you start'", async () => {
    await app.useCompany('QA Garment', { noBaseline: true });
  });

  await test.step("2-3. Click the Settings (gear) icon on the dashboard; on the 'Control Room' row click 'Configure'", async () => {
    await crUi.openControlRoom(app);
  });

  await test.step("4. Search 'Barcode Management' and click 'Configure'", async () => {
    await crUi.search(app, 'Barcode Management');
    await app.click(CONFIGURE, { note: 'Barcode Management > Configure' });
    await app.sleep(2);
    await app.assertVisible(`xpath=${WIN}`, { note: 'the configure window opens' });
  });

  await test.step('5. Read every row of the configure window', async () => {
    const text = ((await page.locator(`xpath=${WIN}`).first().innerText()) || '').replace(/\s+/g, ' ');
    await app.note(`Configure window: ${text.slice(0, 600)}`);
    await app.screenshot('TC_GARM_008_configure');
    for (const r of ROWS) expect(text, `the window shows the row '${r}'`).toMatch(rx(r));
    expect(await valueOf(page, fieldX('Barcode Required')), "Barcode Required = 'Parameter wise' (garment company)").toBe('Parameter wise');
    expect(await valueOf(page, fieldX('Barcode Numbering Style')), 'Barcode Numbering Style = Automatic').toBe('Automatic');
    expect(await valueOf(page, fieldX('Pattern Start From')), 'Pattern Start From holds a number (e.g. 11110000)').toMatch(/^\d+$/);
  });

  await test.step('6. Press Esc; if asked to save, do not save', async () => {
    await app.press('Escape', { note: 'Close the configure window' });
    await app.click(`xpath=${WIN}//button[normalize-space()="No" or normalize-space()="Don't Save"]`, { optional: true, insideModal: true, note: 'do not save' });
    await app.sleep(1.5);
    await app.press('Escape', { note: 'Leave the Control Room' });
    await app.sleep(2);
    const asked = await page.getByText('Save Changes ?').first().isVisible().catch(() => false);
    if (asked) await app.click(crUi.DONT_SAVE_BTN, { insideModal: true, note: "Don't Save" });
    expect(asked, 'nothing is saved: no "Save Changes ?" alert').toBe(false);
  });

  await os.home(app);
});
