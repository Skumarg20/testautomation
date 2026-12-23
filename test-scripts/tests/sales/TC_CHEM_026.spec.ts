// TC_CHEM_026: Near-expiry check uses the bill date, not today (future-dated bill)   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screens from live-verified siblings in QA Pharma Distribution (TC_CHEM_021, 20-Nov-2026): Alt+N 'Party Name', Enter on
// Date -> 'Select Party', bill Settings (#aControlRoomSetting) > Advance Setting > 'Expiry & MFG4' > Configure with
// #nearExpiredItemsonBilling (Ban), btn-Save; typing QA_BATCH_ITEM, batch window 'Closing Qty.', typing the batch
// selects its row; warning 'Near Expiry => Expired On :<Mon YYYY>'; line batch cell col-id batchLinkID. Bill date box
// input[id^="txtbillDate"] with {today+N} (TC_CPUR_008).
// Test data the script makes itself: a NEW batch of QA_BATCH_ITEM (QA_B26_<time>, 2 pcs) bought from QA_SUPPLIER with
// lib/testData.buyBatch, whose expiry month is chosen from today: the month whose LAST day is after today + 90 and not
// after today + 110 (the sheet's own example - QA_B_3M exp 02-2027 for a bill on 24-11-2026 - reads an MM/YYYY expiry as
// the month's last day). So: bill today -> not near-expiry; bill today + 20 -> near-expiry. The sheet's batch QA_B_3M
// (02-2027) no longer fits on 16-Dec-2026 (today + 90 is already past Feb 2027).
// QUESTION: month-end vs month-start reading of an MM/YYYY expiry is UNVERIFIED (sheet refs); month-end is used.
// QUESTION: the Expiry & MFG 'Calculate Near Expiry Days' box id was never read live; the value is read from the panel
// text and must be 90 (the default) - it is not changed by the script.
// Settings: Control Room 'Sale BackDate Billing' / 'Sale Future Date Billing' = Yes (put back by the fixture);
// Expiry & MFG4 'Near By On Sale & Purchase Bill Setting' = Ban, put back to its old value in a finally.
// Destructive: buys one new batch (purchase bill QA-DATA-<batch>); nothing is saved in the two sale bills.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const COMPANY = 'QA Pharma Distribution';
const PARTY = 'QA_Party_Debtor';
const ITEM = 'QA_BATCH_ITEM';
const DAYS = 90;
const AHEAD = 20;
const M = 'ngb-modal-window';
const NEAR = '#nearExpiredItemsonBilling';
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (n: number) => String(n).padStart(2, '0');
const modalsText = async (app: App) => (await app.page.locator(`${M}:visible`).allInnerTexts().catch(() => [])).join('\n').replace(/\s+/g, ' ');

/** The expiry month (last day) with today + 90 < end <= today + 110. */
function expiryMonth(): { y: number; m: number } {
  const t = new Date(); t.setHours(0, 0, 0, 0);
  const lo = new Date(t); lo.setDate(lo.getDate() + DAYS);
  const hi = new Date(t); hi.setDate(hi.getDate() + DAYS + AHEAD);
  for (let k = 0; k < 12; k++) {
    const y = t.getFullYear() + Math.floor((t.getMonth() + k) / 12);
    const m = (t.getMonth() + k) % 12;
    const end = new Date(y, m + 1, 0);
    if (end > lo && end <= hi) return { y, m };
  }
  throw new Error('no expiry month fits today + 90 .. today + 110');
}

/** Bill Settings > Advance Setting > Expiry & MFG4: set Near By to `near`; returns the old value and the panel text. */
async function nearBySetting(app: App, near: string): Promise<{ before: string; text: string }> {
  await os.home(app);
  await app.press('Alt+N', { note: 'Sale Bill (for its Settings)' });
  await app.waitText('Party Name');
  await app.sleep(3);
  await app.press('Enter', { note: 'Date -> party list' });
  await app.waitText('Select Party');
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${PARTY}"]`, { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.click('#aControlRoomSetting', { note: 'Bill Settings (gear icon)' });
  await app.sleep(3);
  await app.click('xpath=(//tabs//ul/li)[last()]', { note: 'Advance Setting tab' });
  await app.sleep(2);
  await app.click("xpath=//*[normalize-space()='Expiry & MFG4']/ancestor::*[.//button[normalize-space()='Configure']][1]//button[normalize-space()='Configure']", { note: 'Expiry & MFG4: Configure' });
  await app.waitText('Expiry Date Required?');
  await app.sleep(1.5);
  const text = await app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => (e as HTMLElement).getClientRects().length).pop() as HTMLElement | undefined;
    if (!m) return '';
    const vals = [...m.querySelectorAll('input')].map((i) => `${i.id}=${(i as HTMLInputElement).value}`).join(' ');
    return `${(m.innerText || '').replace(/\s+/g, ' ')} [inputs: ${vals}]`;
  });
  const before = await app.page.locator(`${NEAR} >> visible=true`).first().evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text?.trim() || '').catch(() => '');
  await app.select(NEAR, near, { note: `Near By On Sale & Purchase Bill Setting = ${near}` });
  await app.assertValue(`${NEAR} >> visible=true`, near);
  await app.click('xpath=//ngb-modal-window//button[@id="btn-Save"]', { insideModal: true, note: 'Save the Expiry & MFG4 settings' });
  await app.sleep(2);
  await app.press('Escape', { optional: true, note: 'Close the settings panel' });
  await os.home(app);
  return { before, text };
}

/** Alt+N with bill date today + `offset`, party, QA_BATCH_ITEM, batch `batch` + Enter. Returns what was shown and if the batch is on the line. */
async function pickBatchOn(app: App, offset: number, batch: string): Promise<{ said: string; onLine: boolean }> {
  await os.home(app);
  await app.press('Alt+N', { note: 'New Sale Bill' });
  await app.waitText('Party Name');
  await app.sleep(3);
  await app.fill('input[id^="txtbillDate"]', offset ? `{today+${offset}}` : '{today}', { note: `Date = today${offset ? ` + ${offset} days` : ''}` });
  await app.press('Enter', { target: 'input[id^="txtbillDate"]', note: 'Date -> party list' });
  await app.waitText('Select Party');
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${PARTY}"]`, { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell' });
  for (const ch of ITEM) await app.press(ch, { note: `Type ${ITEM}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${ITEM}"]`, { insideModal: true });
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1.5);
  for (const ch of batch) await app.press(ch, { note: `Type ${batch}` });
  await app.sleep(2);
  await app.assertVisible(`xpath=//ngb-modal-window//div[@role="row"][contains(@class,"ag-row-selected")][.//div[@col-id="batchName" and normalize-space()="${batch}"]]`, { note: `${batch} is the highlighted batch` });
  const toasts = os.watchToasts(app);
  await app.press('Enter', { note: `Select ${batch}` });
  await app.sleep(2.5);
  const said = `${await toasts()} ${await modalsText(app)}`;
  const onLine = (await app.page.locator(`xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"${batch}")])[1]`).count()) > 0;
  await app.note(`Bill date today+${offset}: shown '${said.trim().slice(0, 200)}', batch on the line: ${onLine}`);
  return { said, onLine };
}

test('Near-expiry check uses the bill date, not today (future-dated bill)',
  { tag: ['@TC_CHEM_026', '@p2', '@sales', '@expiry'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_026', createsData: true });
  const batch = os.freshName('QA_B26').slice(0, 15);
  const exp = expiryMonth();
  const expText = `${MON[exp.m]} ${exp.y}`;
  let nearBefore = '';

  await app.useCompany(COMPANY);
  await test.step(`Precondition: a QA_BATCH_ITEM batch whose expiry is about today + 100 days (${pad(exp.m + 1)}-${exp.y})`, async () => {
    await td.ensureBatchItem(app);
    await td.buyBatch(app, { item: ITEM, batch, mmyy: `${pad(exp.m + 1)}${String(exp.y).slice(2)}`, qty: 2, supplier: 'QA_SUPPLIER' });
    await os.home(app);
  });

  try {
    await test.step('1. Check / set the settings (Control Room and Bill Settings > Advance Setting > Expiry & MFG)', async () => {
      await app.setSetting('Sale BackDate Billing = Yes');
      await app.setSetting('Sale Future Date Billing = Yes');
      const r = await nearBySetting(app, 'Ban');
      nearBefore = r.before;
      await app.note(`Expiry & MFG4 panel: ${r.text.slice(0, 600)}`);
      expect(r.text, 'Calculate Near Expiry Days = 90').toMatch(/Near Expiry Days\D{0,40}90\b|=90\b/i);
    });

    let today = { said: '', onLine: false };
    await test.step('2-3. Press Alt+N; Date = today (24-11-2026); Enter; party QA_Party_Debtor; Product: QA_BATCH_ITEM; in the batch window select QA_B_3M and press Enter', async () => {
      today = await pickBatchOn(app, 0, batch);
    });

    await test.step('4. Note the result; press Esc and leave without saving', async () => {
      await app.screenshot('TC_CHEM_026_today');
      expect(today.said, 'Bill dated today: the batch is not near-expiry (no warning)').not.toMatch(/Near Expiry/i);
      expect(today.onLine, 'Bill dated today: the batch is put on the line').toBe(true);
      await os.home(app);
    });

    let ahead = { said: '', onLine: true };
    await test.step('5-6. Press Alt+N; Date = today + 20 days (14-12-2026); Enter; party QA_Party_Debtor; Product: QA_BATCH_ITEM; select QA_B_3M and press Enter', async () => {
      ahead = await pickBatchOn(app, AHEAD, batch);
    });

    await test.step('7. Note the result; leave without saving; put the settings back', async () => {
      await app.screenshot('TC_CHEM_026_ahead');
      expect(ahead.said, `Bill dated today + 20: near-expiry warning 'Near Expiry => Expired On :${expText}'`).toMatch(new RegExp(`Near Expiry\\s*=>\\s*Expired On\\s*:?\\s*${expText}`, 'i'));
      expect(ahead.onLine, 'Bill dated today + 20: the batch is banned (not put on the line)').toBe(false);
      await os.home(app);
    });
  } finally {
    if (nearBefore && nearBefore !== 'Ban') await nearBySetting(app, nearBefore).catch(() => undefined);
  }
  await os.home(app);
});
