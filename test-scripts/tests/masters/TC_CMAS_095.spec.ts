// TC_CMAS_095: Agency More Option shows remark, status, store room, prohibit and reorder fields   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Company: QA GST Billing General (the default QA company; the sheet says QA Billing General, 'any QA test company works').
// Agency screen: side-menu search 'Agency' > 'Master / Inventory Master / Agency', F2 Create, name box #txtCName
// (masters/TC_CMAS_090, 092); More Option tick #drpMoreOption (backend/knowledge/inventory.yaml 'Company (Agency)').
// TODO live: the More Option boxes have no known ids (KB: remark max 80, storeno max 3, reorderpref max 3 default 1);
// they are found by their labels.
// Test data: none. Not destructive (the form is closed with Esc, nothing is saved).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const label = (text: string) => `xpath=(//*[not(self::script)][starts-with(normalize-space(text()),"${text}")])[1]`;
const box = (text: string) => `xpath=(//*[not(self::script)][starts-with(normalize-space(text()),"${text}")]/following::*[self::input or self::textarea][1])[1]`;

async function home(app: App): Promise<void> {
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

/** Side-menu search (masters/TC_CMAS_124, passed): hover the menu, type, click the full menu path. */
async function menu(app: App, search: string, path: string): Promise<void> {
  await home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true });
  await app.sleep(2);
  await app.click(`xpath=//p[normalize-space()="${path}"]`, { insideModal: true });
  await app.sleep(3);
}

test('Agency More Option shows remark, status, store room, prohibit and reorder fields → Agency Create → More Option → Store Room No. ABCD keeps ABC, Print Remark keeps 80 of 81, Reorder Preferences 1 → Esc',
  { tag: ['@TC_CMAS_095', '@p3', '@masters', '@agency'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_095', createsData: false });
  // 81 characters: 'QA remark ' + digits, so the first 80 are known
  const remark81 = ('QA remark ' + '1234567890'.repeat(8)).slice(0, 81);

  await test.step('1. Log in and open the QA Billing General company', async () => {
    await app.useCompany(os.COMPANY);
  });

  await test.step("2-3. Open Master > Inventory Master > Agency; click 'Create' - the 'Create Agency' window opens", async () => {
    await menu(app, 'Agency', 'Master / Inventory Master / Agency');
    await app.waitText('List');
    await app.press('F2', { note: 'Create' });
    await app.waitText('Create');
    await app.assertVisible('#txtCName', { note: 'Create Agency form is open' });
  });

  await test.step("4. Tick 'More Option'", async () => {
    await app.click('#drpMoreOption', { note: 'More Option' });
    await app.sleep(1.5);
  });

  await test.step('5. Read the extra fields that appear', async () => {
    for (const f of ['Print Remark', 'Status', 'Store Room No', 'Prohibit', 'Reorder Preference']) {
      await app.assertVisible(label(f), { note: `More Option field '${f}' is shown` });
    }
  });

  await test.step("6. In 'Store Room No.' type ABCD (4 characters)", async () => {
    await app.fill(box('Store Room No'), 'ABCD', { note: 'Store Room No. ABCD' });
    const kept = await app.readValue(box('Store Room No'), 'storeRoom');
    if (!app.failed) expect(kept, 'Store Room No. keeps only 3 characters (ABC)').toBe('ABC');
  });

  await test.step("7. In 'Print Remark' paste an 81-character text", async () => {
    await app.fill(box('Print Remark'), remark81, { note: 'Print Remark: 81 characters' });
    const kept = await app.readValue(box('Print Remark'), 'printRemark');
    if (!app.failed) {
      expect(kept.length, 'Print Remark took the typed text').toBeGreaterThan(0);
      expect(kept.length, 'Print Remark keeps at most 80 characters').toBeLessThanOrEqual(80);
      expect(kept, 'what Print Remark keeps is the start of the typed text (typing stopped, nothing else changed)').toBe(remark81.slice(0, kept.length));
    }
  });

  await test.step("8. Read 'Reorder Preferences'", async () => {
    const v = await app.readValue(box('Reorder Preference'), 'reorderPref');
    if (!app.failed) expect(v.trim(), 'Reorder Preferences shows default 1').toBe('1');
  });

  await test.step('9. Press Esc to close without saving', async () => {
    await app.press('Escape');
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'Close without saving: Yes' });
    await app.sleep(2);
    await home(app);
  });
});
