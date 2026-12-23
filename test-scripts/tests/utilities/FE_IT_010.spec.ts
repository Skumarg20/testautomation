// FE_IT_010: Series-wise format is used before the company default but after the party format   (P2, Integration)
// Reviewer (templates cases.xlsx, 'Not Proper'): Manage Invoice Layout shows modules and sub-modules, not series - the series
// format is set in the series' own settings. Corrected steps below, word for word.
// Expected: QA_S2 bill of QA_Party_Debtor: 'Full-Page'; bill in the other series: the Manage Invoice Layout default; QA_S2
//           bill of QA_Party_Fmt: the party (ledger) format (priority Ledger > Series > Default, Jira MBC-12465).
// Screens (live 17-Dec-2026, QA GST Chemist): Control Room > Multi Series (Yes) > Configure > 'Select for Series' tree:
// a.plusMinusIcon + a.newLabel 'Sale Bill' (parent series 'Default'); F2 New: Series Name #txtSeries, Prefix #txtPrefix,
// PrintFormatType (Template | Designer), Print Format #drpPrF (the company's Custom Templates only), F10 Save / Update.
// Ledger Others > Invoice Format and the series Print Format offer only company (Custom) templates: the copies 'Full-Page'
// and 'Pharma Full Page' are made when absent (tpl.ensureCustomTemplate). A new bill asks 'Select Series' (TC_CSAL_012).
// Data: series QA_S2 (made when absent, kept), ledger QA_Party_Fmt (made when absent) with party format 'Pharma Full Page'
// for this case. Put back: QA_S2 Print Format, Manage Invoice Layout Sale > Bill row, QA_Party_Fmt format 'Full-Page'
// (FE_IT_009's), Multi Series (fixture).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';
import * as cr from '../../lib/controlRoom';

const SERIES = 'QA_S2';
const PARTY_FMT = 'QA_Party_Fmt';
const SERIES_FMT = 'Full-Page';
const PARTY_FMT_TPL = 'Pharma Full Page';
const label = (t: string) => `xpath=//a[contains(@class,"newLabel")][normalize-space()="${t}"]`;

/** Control Room > Multi Series > Configure > Sale Bill (tree expanded). */
async function openSaleBillSeries(app: App): Promise<void> {
  await id.toDashboard(app.page);
  await cr.openControlRoom(app.page);
  const sf = app.page.locator('#controlRoomSearchField:visible, input[placeholder*="Search"]:visible').first();
  await sf.fill('Multi Series');
  await app.sleep(2);
  await app.page.getByRole('button', { name: 'Configure' }).first().click();
  await app.waitText('Select for Series');
  await app.sleep(2);
  await app.click(label('Sale Bill'), { note: 'Sale Bill' });
  await app.sleep(1.5);
  await app.click(`xpath=//a[contains(@class,"newLabel")][normalize-space()="Sale Bill"]/preceding-sibling::a[contains(@class,"plusMinusIcon")][1]`, { optional: true, note: 'Expand Sale Bill (+)' });
  await app.sleep(2);
}

/** The open series form: Print Format = Template + `format` (or 'Select'), then F10 Save / Update. */
async function setSeriesFormat(app: App, format: string): Promise<void> {
  await app.select('#PrintFormatType', 'Template', { note: 'Print Format type: Template' });
  await app.sleep(1);
  await app.select('#drpPrF', format, { note: `Print Format ${format}` });
  await app.sleep(1);
  const read = tpl.watchMessages(app);
  await app.click('#btnPrimary', { note: 'F10 Save / Update' });
  await app.sleep(3);
  await app.note(`Series save answered: ${await read()}`);
}

test("Series format before default, after party → series QA_S2 Invoice Format Full-Page → Manage Invoice Layout Sale > Bill: Invoice Template, default format → Ctrl+F5 → QA_S2 bill of QA_Party_Debtor: Full-Page → other series bill: layout default → QA_S2 bill of QA_Party_Fmt: party format → restore",
  { tag: ['@FE_IT_010', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_010', createsData: true });
  const page = app.page;
  await id.enterCompany(app, tpl.COMPANY);
  let seriesWas = '';
  let layoutBefore: id.LayoutRow | null = null;
  let def = '';

  // Preconditions / test data (ensure steps)
  await app.ensureSetting('Multi Series = Yes');
  await tpl.ensureCustomTemplate(app, 'Sale Bill', SERIES_FMT);
  await tpl.ensureCustomTemplate(app, 'Sale Bill', PARTY_FMT_TPL);
  def = (await tpl.defaultCard(page))?.name ?? '';
  await app.note(`Company Sale Bill default = ${def}`);
  expect(def, 'a Sale Bill default is marked').not.toBe('');
  await tpl.ensurePartyFormat(app, PARTY_FMT, PARTY_FMT_TPL);

  try {
    await test.step(`1. In the settings of series QA_S2, set Invoice Format = 'Full-Page' (confirm the exact path in the app)`, async () => {
      await openSaleBillSeries(app);
      if (await page.locator(label(SERIES)).count()) {
        await app.click(label(SERIES), { note: `Series ${SERIES}` });
        await app.sleep(2);
        seriesWas = (await page.locator('#drpPrF').evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text ?? '').catch(() => '')).trim();
      } else {
        await app.note(`TEST DATA: Sale Bill series ${SERIES} is missing - creating it (F2 New)`);
        await app.press('F2', { note: 'F2 New series' });
        await app.sleep(2);
        await app.fill('#txtSeries', SERIES, { note: `Series Name ${SERIES}` });
        await app.fill('#txtPrefix', 'QS2', { note: 'Prefix QS2' });
        seriesWas = 'Select';
      }
      await app.note(`Series ${SERIES} Print Format before = '${seriesWas}' (path: Control Room > Multi Series > Configure > Sale Bill > ${SERIES})`);
      await setSeriesFormat(app, SERIES_FMT);
      // read back
      await openSaleBillSeries(app);
      await app.click(label(SERIES), { note: `Series ${SERIES} again` });
      await app.sleep(2);
      const now = (await page.locator('#drpPrF').evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text ?? '')).trim();
      expect(now, `series ${SERIES} keeps Print Format ${SERIES_FMT}`).toBe(SERIES_FMT);
      await app.screenshot('FE_IT_010_series');
      await id.toDashboard(page);
    });

    await test.step('2. Go to Control Room > Invoice Format > Manage Invoice Layout > Sale > Bill: tick Invoice Template, select the default format, Save, press Ctrl+F5', async () => {
      await id.openInvoiceLayout(app, 'Sale');
      layoutBefore = await id.readLayoutRow(page, 'Bill');
      await app.note(`Manage Invoice Layout Sale > Bill before: ${JSON.stringify(layoutBefore)}`);
      await id.setLayoutRow(app, 'Bill', 'template', def);
      await id.closeLayout(page);
      await tpl.ctrlF5(app);
    });

    await test.step("3. Save a bill in QA_S2 for QA_Party_Debtor: 'Full-Page' should be selected", async () => {
      await tpl.chemistDoc(app, { series: SERIES });
      expect(await tpl.selectedFormat(page), `${SERIES} bill of ${tpl.PARTY}: the series format`).toBe(SERIES_FMT);
      await tpl.leavePrint(app);
    });

    await test.step('4. Save a bill in another series: the layout default should be selected', async () => {
      await tpl.chemistDoc(app, { series: 'Default' });
      expect(await tpl.selectedFormat(page), 'bill in the other series (Default): the layout default').toBe(def);
      await tpl.leavePrint(app);
    });

    await test.step('5. Save a QA_S2 bill for QA_Party_Fmt: the party (ledger) format should be selected', async () => {
      await tpl.chemistDoc(app, { series: SERIES, party: PARTY_FMT });
      const got = await tpl.selectedFormat(page);
      await app.screenshot('FE_IT_010_party');
      await tpl.leavePrint(app);
      expect(got, `${SERIES} bill of ${PARTY_FMT}: the party format ${PARTY_FMT_TPL} (Ledger > Series)`).toBe(PARTY_FMT_TPL);
    });
  } finally {
    await test.step('6. Restore the old settings', async () => {
      try {
        await openSaleBillSeries(app);
        if (await page.locator(label(SERIES)).count()) {
          await app.click(label(SERIES), { note: `Series ${SERIES}` });
          await app.sleep(2);
          await setSeriesFormat(app, seriesWas || 'Select');
        }
      } catch (e) { console.log(`  [put back] FAILED: series ${SERIES} Print Format back to '${seriesWas}' by hand. ${String(e).slice(0, 160)}`); }
      await id.toDashboard(page);
      const lb = layoutBefore as id.LayoutRow | null;
      if (lb && lb.format) {
        try {
          await id.openInvoiceLayout(app, 'Sale');
          const now = await id.readLayoutRow(page, 'Bill');
          if (now.format !== lb.format || now.designer !== lb.designer) await id.setLayoutRow(app, 'Bill', lb.designer ? 'designer' : 'template', lb.format);
          await id.closeLayout(page);
        } catch (e) { console.log(`  [put back] FAILED: Manage Invoice Layout Sale > Bill back to ${JSON.stringify(lb)} by hand. ${String(e).slice(0, 160)}`); }
      }
      await tpl.putBackPartyFormat(app, PARTY_FMT, 'Full-Page');
    });
  }
});
