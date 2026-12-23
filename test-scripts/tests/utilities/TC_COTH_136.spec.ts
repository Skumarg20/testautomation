// TC_COTH_136: Drug Helpline header icon is shown for chemist and pharma companies only   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Live evidence: the header text 'Drug Helpline' is clicked in TC_COTH_161 (QA GST Pharma Distribution) and TC_CHEM_106
// (QA GST Chemist), both passed 18-Nov-2026. Here the icon is looked for by that text or its title / aria-label.
// Companies: QA Chemist, QA Pharma Distribution (the sheet's) and QA GST Billing General (os.COMPANY, the sheet's QA
// Billing General).
// QUESTION: the sheet's expected for QA Billing General is "record what is shown; raise a query if it appears (PO
// decision)"; the title says "chemist and pharma companies ONLY", so the script asserts it is NOT shown there. If the
// PO decides otherwise, change that one assert.
// Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const DRUG = 'xpath=//*[normalize-space(text())="Drug Helpline" or @title="Drug Helpline" or @aria-label="Drug Helpline" or @data-original-title="Drug Helpline"]';

/** Is the Drug Helpline header icon visible now? */
async function drugHelpline(app: App, company: string): Promise<boolean> {
  await app.useCompany(company);
  await os.home(app);
  await app.sleep(2);
  const loc = app.page.locator(DRUG);
  let shown = false;
  const n = Math.min(await loc.count(), 10);
  for (let i = 0; i < n && !shown; i++) shown = await loc.nth(i).isVisible().catch(() => false);
  await app.screenshot(`TC_COTH_136_${company.replace(/\W+/g, '_')}`);
  await app.note(`${company}: Drug Helpline ${shown ? 'shown' : 'not shown'}`);
  return shown;
}

test('Drug Helpline header icon is shown for chemist and pharma companies only',
  { tag: ['@TC_COTH_136', '@p2', '@utilities', '@header'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_136', createsData: false });
  const seen: Record<string, boolean> = {};

  await test.step("1. Open QA Chemist and look at the header icons for 'Drug Helpline'", async () => {
    seen['QA Chemist'] = await drugHelpline(app, 'QA Chemist');
  });

  await test.step('2. Switch company to QA Pharma Distribution and look again', async () => {
    seen['QA Pharma Distribution'] = await drugHelpline(app, 'QA Pharma Distribution');
  });

  await test.step('3. Switch company to QA Billing General and look again', async () => {
    seen[os.COMPANY] = await drugHelpline(app, os.COMPANY);
  });

  await test.step('4. Write down for each company whether Drug Helpline is shown', async () => {
    await app.note(`Drug Helpline shown: ${JSON.stringify(seen)}`);
    expect(seen['QA Chemist'], 'Drug Helpline icon is shown for QA Chemist').toBe(true);
    expect(seen['QA Pharma Distribution'], 'Drug Helpline icon is shown for QA Pharma Distribution').toBe(true);
    expect(seen[os.COMPANY], 'Drug Helpline icon is NOT shown for the non-pharma QA Billing General (title: chemist and pharma only)').toBe(false);
  });

  await os.home(app);
});
