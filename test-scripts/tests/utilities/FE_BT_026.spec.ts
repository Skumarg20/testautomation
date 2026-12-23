// FE_BT_026: Label setup: zero or negative spacing and margins are reset to 0.00   (P3, Edge)
// Expected: Each value becomes 0.00 on focus-out.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 27; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; designer -> Setting (label setup)
// Test data (sheet): V Space -1, H Space 0, Left -2
// Company QA GST Chemist; data: nothing saved
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Label setup: zero or negative spacing and margins become 0.00 → Create (F2) → Setting → V Space -1, H Space 0, Left -2, Tab out of each → each shows 0.00',
  { tag: ['@FE_BT_026', '@p3', '@utilities', '@barcode', '@design-label-setup'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_026', createsData: false });
  await app.useCompany(bc.CHEMIST);
  await bc.openTemplateList(app);
  await bc.newDesign(app);
  await bc.openSetting(app);
  for (const [c, v] of [['vspace', -1], ['hspace', 0], ['left', -2]] as const) {
    await bc.setupValue(app, c, v);
    expect(await bc.setupRead(app, c), `${c} ${v} -> 0.00`).toBe('0.00');
  }
  await app.screenshot('FE_BT_026');
  await bc.home(app);
});
