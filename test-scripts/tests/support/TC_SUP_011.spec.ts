// TC_SUP_011: Cascade: pick a Main Disposition   (P2; scenario SH-11)
// Source: test-cases/library/support.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: from the Angular source as read by ai-projects e2e/pages/support/ticket_modal.py (#Main_Disposition,
// #Sub_Disposition); "Create/F2" / "Create Ticket" as TC_SUP_017/019 use them live.
// Expected lists are DERIVED, not guessed: the script reads the live MargSupport/MargSupportStaticData response (a read)
// and computes, for the chosen Main Disposition ID, the sub-dispositions whose Subdispositionid equals it
// (create-ticket.component.ts:453-474, filter at :462). Field names SubDispostion / ProblemTypeMargBook / Subdispositionid
// are the ones the Angular source reads (via ai-projects desk_feed.py).
// Test data: none made; nothing is saved. Any support-desk write / OTP / SMS / mail / WhatsApp request is aborted.
// Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Locator, Page, Response, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Chemist';
const SENDS = /MargSupport\/Save|MBSupportDeleteRecord|MBSupportUpdateStatus|MBSupportInsertChatRecord|SendOTP|CheckOTP|SendSMS|SendBulkSMS|ForgotPasswordMail|SendEmail|SendWhatsapp|Whatsapp\/sendMessage/i;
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
/** Close (no save); a "discard?" confirm, if the app asks one, is answered Yes (TC_SUP_019's clean-up does the same) */
async function closeWithoutSaving(page: Page, modal: Locator): Promise<void> {
  await modal.getByRole('button', { name: 'Close', exact: true }).click();
  const yes = page.locator('#btnYes');
  await yes.waitFor({ state: 'visible', timeout: 2000 }).then(() => yes.click(), () => undefined);
  await expect(modal, 'the Create Ticket window is closed').toHaveCount(0, { timeout: 15000 });
}

test('Cascade: pick a Main Disposition → cursor moves to Sub Disposition → Sub Disposition lists only that Main\'s sub-dispositions → changing Main changes them',
  { tag: ['@TC_SUP_011', '@p2', '@support', '@ticket'] }, async ({ app }) => {
  app.meta({ id: 'TC_SUP_011', createsData: false });
  const page = app.page;
  const drawer = page.locator('.helpPanel .help-window');
  const modal = page.locator('ngb-modal-window').filter({ hasText: 'Create Ticket' });
  const main = modal.locator('#Main_Disposition');
  const sub = modal.locator('#Sub_Disposition');
  let tree: Tree | null = null;
  const onResponse = async (r: Response) => {
    if (DISPOSITIONS.test(r.url()) && r.ok()) { try { tree = readTree(await r.json()); } catch { /* not JSON: tree stays null and the test fails below */ } }
  };
  const subsOf = (mainId: string) => tree!.sub.filter((s) => s.parent === mainId).map((s) => s.name);
  let first: Opt | undefined;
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
      await expect.poll(() => tree !== null, { message: 'the disposition data (MargSupportStaticData) was read', timeout: 30000 }).toBe(true);
      // the main options shown, in screen order, that have at least one sub-disposition in the data
      const shown = real(await options(main));
      const usable = shown.map((n) => tree!.main.find((m) => m.name === n && !HIDDEN_MAIN.includes(m.id))).filter((m): m is Opt => !!m);
      first = usable[0];
      expect(first, 'the Main Disposition list has a real option from the disposition data').toBeTruthy();
    });

    await test.step('6. Open the Sub Disposition list and note it (empty or only "Select")', async () => {
      expect(real(await options(sub)), 'before a Main Disposition is picked, Sub Disposition is empty or only "Select"').toEqual([]);
    });

    await test.step('7. In Main Disposition * pick an option, e.g. the first real option', async () => {
      await main.selectOption({ label: first!.name });
    });

    await test.step('8. Look where the cursor is', async () => {
      await expect(sub, 'after picking a Main Disposition the cursor moves to Sub Disposition').toBeFocused({ timeout: 5000 });
    });

    await test.step('9. Open the Sub Disposition list', async () => {
      const want = subsOf(first!.id);
      expect(want.length, `the data has sub-dispositions for "${first!.name}"`).toBeGreaterThan(0);
      await expect.poll(async () => sorted(real(await options(sub))), {
        message: `Sub Disposition lists only the sub-dispositions of "${first!.name}" (Subdispositionid = ${first!.id})`, timeout: 10000,
      }).toEqual(sorted(want));
    });

    await test.step('10. Change Main Disposition to a different option and open Sub Disposition again', async () => {
      const firstSubs = sorted(subsOf(first!.id));
      const shown = real(await options(main));
      const other = shown.map((n) => tree!.main.find((m) => m.name === n && m.id !== first!.id && !HIDDEN_MAIN.includes(m.id)))
        .find((m): m is Opt => !!m && JSON.stringify(sorted(subsOf(m.id))) !== JSON.stringify(firstSubs));
      expect(other, 'the data has a second Main Disposition with other sub-dispositions').toBeTruthy();
      await main.selectOption({ label: other!.name });
      await expect.poll(async () => sorted(real(await options(sub))), {
        message: `changing Main Disposition to "${other!.name}" changes the Sub Disposition options accordingly`, timeout: 10000,
      }).toEqual(sorted(subsOf(other!.id)));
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
