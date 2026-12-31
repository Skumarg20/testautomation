// TC_GRBI_298: Basis dropdown in the item grid offers <>, >= and =   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word);
//   tracker 'MargBooks_QA_Tracker_Date_Wise.xlsx' sheet 'Testing Team' row 534 (Priyanka: 'Tested by anuj sir').
// Test data the script makes itself: a scheme name QA_Sch_298_<time> (never saved); QA_Item_GST12 only when it is missing.
// Data notes: company QA Grocery (the case's YAML use_company / the sheet); Sales Promotions = Yes is set (No in the QA
//   baseline; the fixture puts it back). Code: Basis lookup 1255 (1 '<>', 2 '>=', 3 '='), EditBasisTemplate.
// Destructive: no (the scheme is closed without saving).
// Baseline run 30-Dec (runs/base): the From Date editor of the applicability grid did not open on the second click
//   (timing); the shared F3 step now clicks / double-clicks / presses Enter until it opens (lib/trackerF3Steps.ts).
// Written 16-Dec-2026 from the sheet steps; reworked 30-Dec-2026 by tracker agent F3.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import { ensureItem } from '../../lib/testData';
import * as f3 from '../../lib/trackerF3Steps';

const COMPANY = 'QA Grocery';
const ITEM = 'QA_Item_GST12';

test('Basis options → Create Scheme Item - Free/Discount, criteria Item → applicability today → Go To Grid → row 1 QA_Item_GST12 → Basis offers exactly <>, >=, =',
  { tag: ['@TC_GRBI_298', '@p3', '@masters', '@scheme'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_298', createsData: false });
  const sch = os.freshName('QA_Sch_298');
  try {
    await test.step('Precondition: company QA Grocery; Control Room > Sales Promotions = Yes; a QA item (QA_Item_GST12)', async () => {
      await app.useCompany(COMPANY);
      await app.setSetting('Sales Promotions = Yes');   // No in the QA baseline: the fixture puts it back after the test
      await ensureItem(app, ITEM);                      // created only when it is missing (lib/testData.ts)
    });
    await test.step('1. Open Master > Sales Promotions', async () => {
      await f3.openSchemes(app);
    });
    await test.step('2. Press F2 (or click Create); the Create scheme screen opens', async () => {
      await f3.newScheme(app);
    });
    await test.step('3-4. Scheme Name: a test name; Scheme Type: Item - Free/Discount; Selection Criteria: Item', async () => {
      await f3.header(app, sch, 'Item - Free/Discount', 'Item');
    });
    await test.step('5. In the applicability grid enter From date / To date = today and From / To time 00:00 - 23:59', async () => {
      await f3.applicability(app);
    });
    await test.step('6-7. Click Go To Grid; on row 1 select the item', async () => {
      await f3.gridItem(app, ITEM);
    });
    await test.step('8. Open the Basis dropdown and read the options', async () => {
      await f3.openCell(app, 'basis', '#drp-basis-0');
      const got = (await f3.optionsOf(app, '#drp-basis-0')).filter((o) => !f3.BLANK.test(o));
      await app.note(`Basis offers: ${got.join(' | ')}`);
      await app.screenshot('TC_GRBI_298_basis');
      if (!app.failed) expect([...got].sort(), "Basis offers exactly '<>', '>=' and '='").toEqual(['<>', '>=', '='].sort());
    });
    await test.step('9. Esc without saving', async () => {
      await f3.leaveScheme(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
