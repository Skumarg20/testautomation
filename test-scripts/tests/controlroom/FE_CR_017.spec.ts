// FE_CR_017: Control Room expiry window opens only when Expiry Date or MFG Date is on   (P3)
// Sheet: Verified in App = Removed, but the reviewer wrote corrected steps (column Q), so they are run:
//   1. Settings > Control Room > Configure  2. Expiry Date and MFG Date off, Esc > Save > OK  3. the expiry window does
//   not open  4. Expiry Date on, Esc > Save > OK  5. the expiry window opens  6. restore the old values, Esc > Save > OK.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist). Live 22-Dec-2026 (probe): the expiry rows
//   are 'Expiry & MFG4' with a Configure button (one per document); the window (ControlRoomSettingTxnExpiry, KB) holds
//   'Expiry Date Required?' and 'MFG Date Required?'. "The window opens" = the row's Configure is offered and opens a
//   window with the expiry settings; when the button is not offered or no window comes, it does not open.
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';
import type { App } from '../../lib/app';

const ROW = 'Expiry & MFG4';
const EXP = 'Expiry Date Required';
const MFG = 'MFG Date Required';

async function setField(app: App, label: string, want: 'Yes' | 'No'): Promise<string> {
  const f = await s.windowField(app, label);
  const isYes = /^(yes|true)$/i.test(f.value);
  if (f.tag === 'select') {
    const opt = (f.options.find((o) => o.trim().toLowerCase() === want.toLowerCase()) ?? want).trim();
    if (f.value.trim() !== opt) await app.select(f.css, opt, { insideModal: true, note: `${label} = ${want}` });
  } else if (isYes !== (want === 'Yes')) {
    await app.page.locator(f.css).first().click();
  }
  await app.sleep(1);
  return f.value;
}

/** Open the first 'Expiry & MFG4' Configure: '' when it does not open, else the window's field labels. */
async function windowOpens(app: App): Promise<string> {
  await s.open(app);
  await ui.search(app, 'Expiry');
  const opened = await s.openRowConfigure(app, ROW);
  let got = '';
  if (opened) {
    const w = await s.windowFields(app);
    got = `${w.title} | ${w.fields.map((f) => `${f.label}=${f.value}`).join('; ')}`.slice(0, 400);
    await app.screenshot('FE_CR_017_window');
    await s.closeWindow(app);
  }
  await s.closeNoSave(app);
  return got;
}

/**
 * Set the two fields in the window, then the window's own Esc (it asks 'Save Changes ?' itself - KB
 * txn-expiry-setting.ts hotkeys) and the Control Room's Esc > Save > OK. Live 22-Dec-2026 the window's X + the
 * Control Room Esc gave no 'Save Changes ?' at all. When no save is offered anywhere, the window is opened again: a
 * value that did not stick is the app's answer (thrown with what was seen).
 */
async function saveFields(app: App, exp: 'Yes' | 'No', mfg: 'Yes' | 'No', shot: string): Promise<void> {
  await s.open(app);
  await ui.search(app, 'Expiry');
  if (!(await s.openRowConfigure(app, ROW))) throw new Error(`the '${ROW}' Configure window did not open to change the settings`);
  const was = `${EXP}=${await setField(app, EXP, exp)}, ${MFG}=${await setField(app, MFG, mfg)}`;
  ui.changedInUi(app, `Control Room > ${ROW} (Configure) > ${EXP}`, exp);
  ui.changedInUi(app, `Control Room > ${ROW} (Configure) > ${MFG}`, mfg);
  if (await s.saveSubWindow(app, shot)) return;
  // nothing was offered for saving: read the window again
  await s.open(app);
  await ui.search(app, 'Expiry');
  let now = '(window did not open)';
  if (await s.openRowConfigure(app, ROW)) {
    now = `${EXP}=${(await s.windowField(app, EXP)).value}, ${MFG}=${(await s.windowField(app, MFG)).value}`;
    await app.screenshot(`${shot}_not_saved`);
    await s.closeWindow(app);
  }
  await s.closeNoSave(app);
  const yes = (v: string) => /=(yes|true)\b/i.test(v);
  const stuck = yes(now.split(',')[0]) === (exp === 'Yes') && yes(now.split(',')[1] ?? '') === (mfg === 'Yes');
  await app.note(`no 'Save Changes ?' after changing the window (${was} -> ${EXP}=${exp}, ${MFG}=${mfg}); reopened: ${now}`);
  if (!stuck) throw new Error(`the change in the '${ROW}' window was not offered for saving (no 'Save Changes ?' at the window or the Control Room) and did not stick: wanted ${EXP}=${exp}, ${MFG}=${mfg}; reopened: ${now}`);
}

test('Expiry window only with Expiry/MFG Date on → QA GST Chemist → Expiry & MFG: Expiry Date Required and MFG Date Required off → Save → the expiry window does not open → Expiry Date on → Save → the window opens → restore', { tag: ['@FE_CR_017', '@p3', '@control_room'] }, async ({ app }) => {
  test.setTimeout(1_500_000);
  app.meta({ id: 'FE_CR_017', createsData: true });
  await app.useCompany('QA GST Chemist');
  // note the old values (and record them for the put-back)
  await s.open(app);
  await ui.search(app, 'Expiry');
  if (!(await s.openRowConfigure(app, ROW))) throw new Error(`no '${ROW}' row with a Configure button`);
  const oldExp = (await s.windowField(app, EXP)).value;
  const oldMfg = (await s.windowField(app, MFG)).value;
  await s.closeWindow(app);
  await s.closeNoSave(app);
  const yn = (v: string) => (/^(yes|true)$/i.test(v.trim()) ? 'Yes' : 'No');
  await app.ensureSetting(`Control Room > ${ROW} (Configure) > ${EXP} = ${yn(oldExp)}`);
  await app.ensureSetting(`Control Room > ${ROW} (Configure) > ${MFG} = ${yn(oldMfg)}`);
  await app.note(`old values: ${EXP}=${oldExp}, ${MFG}=${oldMfg}`);
  // 2-3: both off -> the expiry window does not open
  await saveFields(app, 'No', 'No', 'FE_CR_017_off_saved');
  const whenOff = await windowOpens(app);
  await app.note(`both off: ${whenOff ? `window opened: ${whenOff}` : 'window did not open'}`);
  // 4-5: Expiry Date on -> the window opens
  await saveFields(app, 'Yes', 'No', 'FE_CR_017_on_saved');
  const whenOn = await windowOpens(app);
  await app.note(`Expiry Date on: ${whenOn ? `window opened: ${whenOn}` : 'window did not open'}`);
  // 6: restore
  await saveFields(app, yn(oldExp) as 'Yes' | 'No', yn(oldMfg) as 'Yes' | 'No', 'FE_CR_017_restored');
  expect(whenOff, 'with Expiry Date and MFG Date off the expiry window does not open').toBe('');
  expect(whenOn, 'with Expiry Date on the expiry window opens').not.toBe('');
});
