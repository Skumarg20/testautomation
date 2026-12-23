// FE_CR_042: Load Pending Challan saved as Automatic pulls the party's pending challan into a new sale bill   (P2)
// Expected: Automatic: the pending challan's items load into the bill without a selection window. Selection: a
//   selection list is shown.   Review: Not Proper -> reviewer's steps (column Q) used, incl. the restore check.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2: "QA Chemist" -> QA GST Chemist (COMPANY_MAP), Sale Challan
//   = Yes set first; QA_Party_Debtor, QA_Item_GST5 (with stock) and a pending sale challan are created when missing.
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';

const ITEM = 'QA_Item_GST5';
const PARTY = 'QA_Party_Debtor';

async function billForParty(app: import('../../lib/app').App): Promise<{ line: string; windows: string }> {
  await s.home(app);
  await app.press('Alt+n', { note: 'New Sale Bill (Alt+N)' });
  await app.waitText('Party Name');
  await app.sleep(3);
  await s.openPartyList(app);
  await s.pickOrCreateParty(app, PARTY);
  await app.sleep(5);
  const windows = (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [])).join(' || ').replace(/\s+/g, ' ').slice(0, 400);
  const line = ((await app.page.locator('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]').first().innerText().catch(() => '')) || '').trim();
  return { line, windows };
}

test('Load Pending Challan Automatic → QA Chemist → pending challan for QA_Party_Debtor → Selection → Automatic → Save → new Sale Bill for the party: challan items load, no selection window → Esc → restore Selection → new bill: challan selection list shown → Esc', { tag: ['@FE_CR_042', '@p2', '@control_room'] }, async ({ app }) => {
  test.setTimeout(1_500_000);
  app.meta({ id: 'FE_CR_042', createsData: true });
  await app.useCompany('QA Chemist');
  await s.ensure(app, 'select#ddl502', 'Yes');
  await s.ensure(app, 'select#ddl3063', 'Selection');
  await s.ensureStockItem(app, ITEM);
  const chNo = await s.saveSaleChallan(app, PARTY, ITEM, 1);
  await app.note(`TEST DATA: pending sale challan ${chNo} for ${PARTY} (${ITEM} x1)`);
  await s.open(app);
  await app.note(`Load Pending Challan row: ${await s.reveal(app, 'select#ddl3063', 'Load Pending Challan')}`);
  const opts = (await app.page.locator('select#ddl3063 option').allInnerTexts()).map((o) => o.trim());
  await app.note(`Load Pending Challan offers ${JSON.stringify(opts)}`);
  if (!opts.includes('Automatic')) await s.closeNoSave(app);
  expect(opts, "Load Pending Challan offers 'Automatic' (KB setting 140: 1) Automatic 2) Selection 3) Not Required)").toContain('Automatic');
  await s.set(app, 'select#ddl3063', 'Automatic');
  await ui.escSave(app, 'FE_CR_042_refresh');
  const auto = await billForParty(app);
  await app.note(`Automatic: line 1 = ${JSON.stringify(auto.line)}; windows: ${auto.windows || '(none)'}`);
  await app.screenshot('FE_CR_042_automatic');
  expect(auto.line, 'Automatic: the pending challan item loads into the bill').toContain(ITEM);
  expect(auto.windows, 'Automatic: no challan selection window').not.toMatch(/challan/i);
  await s.home(app);
  await s.restoreUi(app, [['select#ddl3063', 'Selection']]);
  const sel = await billForParty(app);
  await app.note(`Selection: line 1 = ${JSON.stringify(sel.line)}; windows: ${sel.windows || '(none)'}`);
  await app.screenshot('FE_CR_042_selection');
  expect(sel.windows, 'Selection: the challan selection list is shown').toMatch(/challan/i);
  await s.home(app);
});
