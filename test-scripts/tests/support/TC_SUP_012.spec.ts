// TC_SUP_012: Cascade: pick a Sub Disposition, then a Problem Type   (P2; scenario SH-12)
// Source: test-cases/library/support.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: from the Angular source as read by ai-projects e2e/pages/support/ticket_modal.py (#Main_Disposition,
// #Sub_Disposition, #ticket-support = Problem Type, #Description, #fileName, attach button title "Attachment");
// Help button, "Raise ticket", "Create/F2", "Create Ticket" and #Description as TC_SUP_017/019 use them live.
// Expected lists are DERIVED, not guessed: the script reads the live MargSupport/MargSupportStaticData response (a read)
// with the field names the Angular source reads (SubDispostion; ProblemTypeMargBook.Subdispositionid;
// SubProblemTypeMargBook.ProblemTypeID - via ai-projects desk_feed.py).
// Problem Type lists the SubProblemTypeMargBook rows whose ProblemTypeID = the chosen Sub Disposition ID
// (create-ticket.component.ts:825-856, filter at :828-830).
// Test data: none made; nothing is saved.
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

test('Cascade: pick a Sub Disposition, then a Problem Type → Problem Type lists only that Sub Disposition\'s problem types → cursor moves to Description',
  { tag: ['@TC_SUP_012', '@p2', '@support', '@ticket'] }, async ({ app }) => {
  app.meta({ id: 'TC_SUP_012', createsData: false });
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
    let chain: { m: Opt; s: Opt; p: Opt } | null = null;
    await test.step('6. Pick a Main Disposition', async () => {
      await expect.poll(() => tree !== null, { message: 'the disposition data (MargSupportStaticData) was read', timeout: 30000 }).toBe(true);
      chain = await firstChain(tree!, main);
      expect(chain, 'the live data has a Main > Sub > Problem Type chain offered on screen').toBeTruthy();
      await main.selectOption({ label: chain!.m.name });
    });

    await test.step('7. In Sub Disposition * pick an option', async () => {
      await sub.selectOption({ label: chain!.s.name });
    });

    await test.step('8. Open the Problem Type list and read its options', async () => {
      const want = tree!.problem.filter((x) => x.parent === chain!.s.id).map((x) => x.name);
      await expect.poll(async () => sorted(real(await options(problem))), {
        message: `Problem Type lists only the problem types of "${chain!.s.name}" (ProblemTypeID = ${chain!.s.id})`, timeout: 10000,
      }).toEqual(sorted(want));
    });

    await test.step('9. Pick a Problem Type', async () => {
      await problem.selectOption({ label: chain!.p.name });
    });

    await test.step('10. Look where the cursor is', async () => {
      await expect(desc, 'after picking a Problem Type the cursor moves to Description').toBeFocused({ timeout: 5000 });
    });

    await test.step('Close the window without saving', async () => {
      await closeWithoutSaving(page, modal);
    });
    expect(guard.sent, 'nothing was sent to the support desk or as a message').toEqual([]);
  } finally {
    page.off('response', onResponse);
    await guard.off();
  }
  await os.home(app);
});
