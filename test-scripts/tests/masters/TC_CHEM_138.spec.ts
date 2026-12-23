// TC_CHEM_138: Salt Master is hidden for trades where it defaults to No   (P3)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Companies: QA Garment, QA Mobile Trade, QA Computer Hardware, QA Automobile; QA Chemist as the control. The 'Salt Master'
// setting is left at each trade's default (nothing is read or changed in Control Room).
// Test data: none.
// Data notes: the Inventory Master entries are read with the side menu's own search box ('Type to search', as
// masters/TC_CMAS_001 / TC_CMAS_090 open Master screens): its results are menu paths such as
// 'Master / Inventory Master / Salt'. QA Chemist must show the Salt entry with the same reading (and it must open the Salt
// List), so the empty result in the other trades proves the entry is hidden.
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const SALT_PATH = 'Master / Inventory Master / Salt';

/** Side menu search 'Salt': every 'Master / Inventory Master / ...' path shown (the sub-menu entries that match). */
async function inventoryMasterEntries(app: App, company: string): Promise<string[]> {
  await app.useCompany(company);
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Salt', { insideModal: true, note: 'Menu search: Salt' });
  await app.sleep(2);
  const paths = (await app.page.locator('xpath=//p[starts-with(normalize-space(),"Master / Inventory Master")]').allInnerTexts().catch(() => [] as string[]))
    .map((t) => t.replace(/\s+/g, ' ').trim());
  await app.note(`${company}: Master > Inventory Master entries for 'Salt': ${paths.join(' ; ') || '(none)'}`);
  await app.screenshot(`TC_CHEM_138_${company.replace(/\W+/g, '_')}`);
  return paths;
}

test('Salt Master is hidden for trades where it defaults to No',
  { tag: ['@TC_CHEM_138', '@p3', '@masters', '@chemist'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_138', createsData: false });

  const noSalt = async (company: string) => {
    const paths = await inventoryMasterEntries(app, company);
    if (!app.failed) expect(paths, `${company}: no 'Salt' entry under Master > Inventory Master`).not.toContain(SALT_PATH);
    await os.home(app);
  };

  await test.step('1-2. Log in and open QA Garment; open Master > Inventory Master and read every sub-menu entry', async () => {
    await noSalt('QA Garment');
  });

  await test.step('3. Repeat in QA Mobile Trade', async () => {
    await noSalt('QA Mobile Trade');
  });

  await test.step('4. Repeat in QA Computer Hardware', async () => {
    await noSalt('QA Computer Hardware');
  });

  await test.step('5. Repeat in QA Automobile', async () => {
    await noSalt('QA Automobile');
  });

  await test.step('6. Open QA Chemist and open Master > Inventory Master for comparison', async () => {
    const paths = await inventoryMasterEntries(app, 'QA Chemist');
    if (!app.failed) expect(paths, "QA Chemist: 'Salt' entry is present under Master > Inventory Master").toContain(SALT_PATH);
    await app.click(`xpath=//p[normalize-space()="${SALT_PATH}"]`, { insideModal: true, note: 'Open Master > Inventory Master > Salt' });
    await app.waitText('Salt List', { note: 'the Salt entry opens the Salt List' });
    await app.screenshot('TC_CHEM_138_salt_list');
  });

  await os.home(app);
});
