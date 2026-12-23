// TC_CHEM_085: Prescription Master = No hides Master > Other Master > Prescription   (P3)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Companies: QA Pharma Distribution (Pharma distributor, business type 13) and QA Chemist (Prescription Master = Yes) to compare.
// Settings: 'Prescription Master', 'Patient Master', 'Doctor Master' are only READ (app.assertSetting), never changed:
//   Pharma No / No / No (crawl values, sheet precondition), Chemist Yes / Yes / Yes.
// Test data: none.
// Data notes: the Master menu entries are read with the side menu's own search box ('Type to search', as masters/TC_CMAS_001
//   and TC_CMAS_090 open Master screens), whose results are the menu paths ('Master / Other Master / Prescription'). The same
//   reading in QA Chemist must find the three entries, so an empty result in Pharma proves the entry is hidden.
//   UNVERIFIED (sheet refs): the menu-hiding rule was not found in code; it is based on crawl values only.
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const PHARMA = 'QA Pharma Distribution';
const CHEMIST = 'QA Chemist';
const ENTRIES = ['Prescription', 'Patient', 'Doctor'];

/** Every 'Master / Other Master / ...' path the side menu search shows for each word (Master > Other Master entries). */
async function otherMasterEntries(app: App): Promise<string[]> {
  const found: string[] = [];
  for (const word of ENTRIES) {
    await os.home(app);
    await app.hover('#lft-dropdown', { note: 'Side menu' });
    await app.sleep(1);
    await app.fill('input[placeholder="Type to search"]', word, { insideModal: true, note: `Menu search: ${word}` });
    await app.sleep(2);
    const paths = (await app.page.locator('xpath=//p[starts-with(normalize-space(),"Master / Other Master")]').allInnerTexts().catch(() => [] as string[]))
      .map((t) => t.replace(/\s+/g, ' ').trim());
    for (const p of paths) if (!found.includes(p)) found.push(p);
  }
  await app.note(`Master > Other Master entries found: ${found.join(' ; ') || '(none)'}`);
  await os.home(app);
  return found;
}

test('Prescription Master = No hides Master > Other Master > Prescription',
  { tag: ['@TC_CHEM_085', '@p3', '@masters', '@chemist'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_085', createsData: false });
  let pharma: string[] = [];
  let chemist: string[] = [];

  await test.step('1. Log in and open company QA Pharma Distribution', async () => {
    await app.useCompany(PHARMA);
    await app.assertSetting('Prescription Master = No', { note: 'precondition (read only): Prescription Master = No' });
    await app.assertSetting('Patient Master = No', { note: 'precondition (read only): Patient Master = No' });
    await app.assertSetting('Doctor Master = No', { note: 'precondition (read only): Doctor Master = No' });
  });

  await test.step('2-3. Open the Master menu and hover Other Master; read the entries listed', async () => {
    pharma = await otherMasterEntries(app);
    await app.screenshot('TC_CHEM_085_pharma');
    if (!app.failed) {
      expect(pharma, 'Pharma: no Prescription entry under Master > Other Master').not.toContain('Master / Other Master / Prescription');
      expect(pharma, 'Pharma: no Patient entry (Patient Master = No)').not.toContain('Master / Other Master / Patient');
      expect(pharma, 'Pharma: no Doctor entry (Doctor Master = No)').not.toContain('Master / Other Master / Doctor');
    }
  });

  await test.step('4. Repeat in QA Chemist (Prescription Master = Yes) and compare', async () => {
    await app.useCompany(CHEMIST);
    await app.assertSetting('Prescription Master = Yes', { note: 'QA Chemist (read only): Prescription Master = Yes' });
    chemist = await otherMasterEntries(app);
    await app.screenshot('TC_CHEM_085_chemist');
    if (!app.failed) {
      for (const e of ENTRIES) expect(chemist, `Chemist: ${e} is listed under Master > Other Master`).toContain(`Master / Other Master / ${e}`);
    }
  });

  await os.home(app);
});
