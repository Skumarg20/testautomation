// TC_SUP_013: Main Disposition list content   (P2; scenario SH-13)
// Source: test-cases/library/support.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: from the Angular source as read by ai-projects e2e/pages/support/ticket_modal.py (#Main_Disposition,
// #Sub_Disposition, #ticket-support = Problem Type, #Description, #fileName, attach button title "Attachment");
// Help button, "Raise ticket", "Create/F2", "Create Ticket" and #Description as TC_SUP_017/019 use them live.
// Test data the script makes itself: the live MargSupportStaticData READ is fetched and passed on, with the hidden
// Main Disposition IDs 60, 61, 62, 71 and 72 ADDED (named "QA Hidden <id>") when the live data lacks them, so the
// sheet's "even if the static-data response contains them" is really tested (hard filter create-ticket.component.ts:479).
// Test data otherwise: none made; nothing is saved.
// Any support-desk write (MargSupport/Save ...) / OTP / SMS / mail / WhatsApp request is aborted and fails the test.
// Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Locator, Page, Response, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';

const COMPANY = 'QA Chemist';
const SENDS = /MargSupport\/Save|MBSupportDeleteRecord|MBSupportUpdateStatus|MBSupportInsertChatRecord|SendOTP|CheckOTP|SendSMS|SendBulkSMS|ForgotPasswordMail|SendEmail|SendWhatsapp|Whatsapp\/sendMessage/i;
const SAVE = /MargSupport\/Save(\?|$)/i;
const DISPOSITIONS = /MargSupport\/MargSupportStaticData/i;
const HIDDEN_MAIN = ['60', '61', '62', '71', '72'];   // never offered (create-ticket.component.ts:479)

async function guardSends(page: Page): Promise<{ sent: string[]; off: () => Promise<void> }> {
  const sent: string[] = [];
  const abort = async (route: Route) => { sent.push(`${route.request().method()} ${route.request().url().split('?')[0]}`); await route.abort(); };
  await page.route(SENDS, abort);
  return { sent, off: () => page.unroute(SENDS, abort) };
}

interface Opt { id: string; name: string; parent: string }
interface Tree { main: Opt[]; sub: Opt[]; problem: Opt[] }
/** MargSupportStaticData -> the three option lists (Data.SubDispostion / ProblemTypeMargBook / SubProblemTypeMargBook) */
function readTree(body: unknown): Tree {
  const b = (body ?? {}) as Record<string, unknown>;
  const d = (b.Data && typeof b.Data === 'object' ? b.Data : b) as Record<string, unknown>;
  const list = (k: string, parent: string): Opt[] => (Array.isArray(d[k]) ? (d[k] as Record<string, unknown>[]) : [])
    .map((x) => ({ id: String(x.ID ?? ''), name: String(x.Name ?? '').trim(), parent: parent ? String(x[parent] ?? '') : '' }));
  return { main: list('SubDispostion', ''), sub: list('ProblemTypeMargBook', 'Subdispositionid'), problem: list('SubProblemTypeMargBook', 'ProblemTypeID') };
}
const options = async (sel: Locator): Promise<string[]> => (await sel.locator('option').allInnerTexts()).map((t) => t.trim());
const real = (names: string[]) => names.filter((n) => n !== 'Select');
const sorted = (a: string[]) => [...a].sort();
/** the first chain Main -> Sub -> Problem Type of the live data whose names are all offered on screen */
async function firstChain(tree: Tree, main: Locator): Promise<{ m: Opt; s: Opt; p: Opt } | null> {
  for (const name of real(await options(main))) {
    const m = tree.main.find((x) => x.name === name && !HIDDEN_MAIN.includes(x.id));
    if (!m) continue;
    for (const s of tree.sub.filter((x) => x.parent === m.id)) {
      const p = tree.problem.find((x) => x.parent === s.id);
      if (p) return { m, s, p };
    }
  }
  return null;
}
/** Close (no save); a "discard?" confirm, if the app asks one, is answered Yes (TC_SUP_019's clean-up does the same) */
async function closeWithoutSaving(page: Page, modal: Locator): Promise<void> {
  await modal.getByRole('button', { name: 'Close', exact: true }).click();
  const yes = page.locator('#btnYes');
  await yes.waitFor({ state: 'visible', timeout: 2000 }).then(() => yes.click(), () => undefined);
  await expect(modal, 'the Create Ticket window is closed').toHaveCount(0, { timeout: 15000 });
}

test('Main Disposition list content → first option "Select" → IDs 60, 61, 62, 71, 72 never listed even when the static data has them',
  { tag: ['@TC_SUP_013', '@p2', '@support', '@ticket'] }, async ({ app }) => {
  app.meta({ id: 'TC_SUP_013', createsData: false });
  const page = app.page;
  const drawer = page.locator('.helpPanel .help-window');
  const modal = page.locator('ngb-modal-window').filter({ hasText: 'Create Ticket' });
  const main = modal.locator('#Main_Disposition');
  const sub = modal.locator('#Sub_Disposition');
  const problem = modal.locator('#ticket-support');
  const desc = modal.locator('#Description');
  let tree: Tree | null = null;
  const onResponse = async (r: Response) => {
    if (DISPOSITIONS.test(r.url()) && r.ok()) { try { tree = readTree(await r.json()); } catch { /* not JSON: tree stays null and the test fails */ } }
  };
  const guard = await guardSends(page);
  page.on('response', onResponse);
  const addHidden = async (route: Route) => {
    const res = await route.fetch();
    const body = (await res.json()) as Record<string, unknown>;
    const d = (body.Data && typeof body.Data === 'object' ? body.Data : body) as Record<string, unknown>;
    const mains = Array.isArray(d.SubDispostion) ? (d.SubDispostion as Record<string, unknown>[]) : [];
    for (const id of HIDDEN_MAIN) {
      if (!mains.some((m) => String(m.ID) === id)) mains.push({ ID: id, Name: `QA Hidden ${id}` });
    }
    d.SubDispostion = mains;
    await route.fulfill({ response: res, json: body });
  };
  await page.route(DISPOSITIONS, addHidden);
  try {
    await test.step('1. Log in and open company QA Chemist; wait for the dashboard', async () => {
      await app.useCompany(COMPANY);
      await expect(page, 'the dashboard is open').toHaveURL(/\/dashboard/, { timeout: 30000 });
    });

    await test.step('2. Click the Help button (question-mark icon, title "Help") in the top header bar', async () => {
      await page.locator('a[title="Help"]').first().click();
      await expect(drawer.getByText(/^\s*Help\s*\?\s*$/).first(), 'the Help drawer is open').toBeInViewport({ timeout: 15000 });
    });

    await test.step('3. In the Help drawer, Support section, click "Raise ticket"', async () => {
      await drawer.getByText('Raise ticket', { exact: true }).first().click();
    });

    await test.step('4. Wait for the "Support Ticket" screen (URL /support/support-ticket) and its ticket grid to load', async () => {
      await expect(page).toHaveURL(/\/support\/support-ticket/, { timeout: 60000 });
      await expect(page.locator('#supportTicket')).toBeVisible({ timeout: 60000 });
    });

    await test.step('5. Click "Create/F2" at the top right (or press F2); the "Create Ticket" window opens', async () => {
      await page.getByRole('button', { name: 'Create/F2' }).click();
      await expect(modal, 'the "Create Ticket" window opens').toBeVisible({ timeout: 30000 });
      await expect(main, 'the window is ready (Main Disposition shown)').toBeVisible();
    });
    await test.step('6. Open the Main Disposition * list', async () => {
      await expect.poll(() => tree !== null, { message: 'the disposition data (MargSupportStaticData) was read', timeout: 30000 }).toBe(true);
      const inData = tree!.main.filter((m) => HIDDEN_MAIN.includes(m.id)).map((m) => m.id);
      expect(sorted(inData), 'the static-data response the screen got contains the IDs 60, 61, 62, 71 and 72').toEqual(sorted(HIDDEN_MAIN));
      await expect(main.locator('option').nth(1), 'the list has real options').toBeAttached({ timeout: 10000 });
    });

    await test.step('7. Read the first option', async () => {
      expect((await options(main))[0], 'the first option is "Select"').toBe('Select');
    });

    await test.step('8. Read all options (in DevTools Elements the option value is the ID)', async () => {
      const names = await options(main);
      const hiddenNames = tree!.main.filter((m) => HIDDEN_MAIN.includes(m.id)).map((m) => m.name);
      expect(names.filter((n) => hiddenNames.includes(n)), 'options with IDs 60, 61, 62, 71 and 72 are never in the list (by name)').toEqual([]);
      // an Angular [ngValue] renders "<index>: <value>"; the ID is the part after the colon
      const values = (await main.locator('option').evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value)))
        .map((v) => v.replace(/^\d+:\s*/, '').replace(/^'(.*)'$/, '$1').trim());
      expect(values.filter((v) => HIDDEN_MAIN.includes(v)), 'no option value is one of the IDs 60, 61, 62, 71, 72').toEqual([]);
    });

    await test.step('Close the window without saving', async () => {
      await closeWithoutSaving(page, modal);
    });
    expect(guard.sent, 'nothing was sent to the support desk or as a message').toEqual([]);
  } finally {
    page.off('response', onResponse);
    await page.unroute(DISPOSITIONS, addHidden);
    await guard.off();
  }
  await os.home(app);
});
