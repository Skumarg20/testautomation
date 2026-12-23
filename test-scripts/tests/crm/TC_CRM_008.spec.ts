// TC_CRM_008: The All status filter can be chosen and a count is shown   (P2)
// Source: test-cases/library/crm.yaml (title, priority) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none (0 rows allowed). Company QA Billing General (as the sheet).
// Data notes: radios / "Count: N" as seen live 10-Oct-2026 (PA-03 LIVE). "N = number of rows of every status" is proven as
// Count(All) = Count(Pending) + Count(Approved) + Count(Reject), each read from its own radio.
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Request, Route } from '@playwright/test';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';
import { settings } from '../../lib/config';
// ---------------------------------------------------------------- local helpers (CRM screens)
// Sidebar selectors from ai-projects e2e/pages/accounting/accounting_menu.py + pages/crm/crm_menu.py (seen live 09/10-Oct-2026):
// the sidebar is div.lft-cmp (toggle span.lft-toggle-bar), each group is an li.grandParent whose link is named
// "<icon alt> <label>" (e.g. "CRM CRM"), its entries are the links of the group's inner list.
const CRM_LINK = /^(CRM )?CRM$/;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pad2 = (n: number) => String(n).padStart(2, '0');
/** A made-up test mobile number (9000000xxx): never a real customer's. */
const fakeMobile = () => `9000000${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`;

/** Open an app path by URL. Not app.goto: its not-authorized check SKIPS the test, and here that page must FAIL it. */
async function openPath(app: App, p: string): Promise<void> {
  await app.note(`Open ${p} by URL`);
  await app.page.goto(`${settings.BASE_URL}${p}`, { waitUntil: 'domcontentloaded' });
  await app.page.waitForLoadState('load').catch(() => undefined);
  await app.sleep(3);
}

/** Is the app's not-authorized / access-denied page shown? */
async function notAuthorizedShown(app: App): Promise<boolean> {
  if (await app.page.locator('error-page >> visible=true').count().catch(() => 0)) return true;
  const body = (await app.page.innerText('body').catch(() => '')).toLowerCase();
  return /not authori[sz]ed|access denied|don't have (the )?permission/.test(body);
}

/** The h1 heading of the open screen. */
const heading = (app: App, name: string | RegExp) => app.page.getByRole('heading', { name, level: 1 });

function crmSection(app: App) {
  return app.page.locator('li.grandParent').filter({ has: app.page.getByRole('link', { name: CRM_LINK }) }).first();
}

/** Open the left sidebar (menu icon) if it is collapsed. */
async function openSidebar(app: App): Promise<void> {
  const side = app.page.locator('div.lft-cmp').first();
  if (!(await side.isVisible().catch(() => false))) {
    await app.click('span.lft-toggle-bar', { note: 'Open the left sidebar (menu icon)' });
    await app.sleep(1.5);
  }
  await expect(side, 'the left sidebar is open').toBeVisible({ timeout: 15000 });
}

/** Click the "CRM" group until its entries show (the first click can be eaten by the menu animation). */
async function expandCrm(app: App): Promise<void> {
  const group = app.page.getByRole('link', { name: CRM_LINK }).first();
  await expect(group, 'a "CRM" group is present in the sidebar').toBeVisible({ timeout: 30000 });
  const entries = crmSection(app).getByRole('list').getByRole('link');
  for (let i = 0; i < 3 && !(await entries.first().isVisible().catch(() => false)); i++) {
    await group.click();
    await app.sleep(1.5);
  }
  await expect(entries.first(), 'the CRM group is expanded and shows its entries').toBeVisible({ timeout: 10000 });
}

/** The entries listed under CRM, top to bottom. */
async function crmEntries(app: App): Promise<string[]> {
  await openSidebar(app);
  await expandCrm(app);
  const links = crmSection(app).getByRole('list').getByRole('link');
  return (await links.allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

/** Sidebar: CRM > `entry` (fails when the entry is not listed). */
async function openCrmEntry(app: App, entry: string): Promise<void> {
  await openSidebar(app);
  await expandCrm(app);
  const link = crmSection(app).getByRole('link', { name: new RegExp(`^(${esc(entry)} )?${esc(entry)}$`) }).first();
  await expect(link, `CRM > ${entry} is in the sidebar`).toBeVisible({ timeout: 15000 });
  await link.click();
  await app.sleep(3);
}

/** Is `entry` listed under CRM right now? */
async function crmHas(app: App, entry: string): Promise<boolean> {
  return (await crmEntries(app)).some((e) => e.toLowerCase() === entry.toLowerCase());
}

/** Wait (at most `ms`) until the toasts seen so far match `re`; returns all toasts seen. */
async function toastMatching(app: App, read: () => Promise<string>, re: RegExp, ms = 20000): Promise<string> {
  let t = '';
  for (let w = 0; w <= ms; w += 500) {
    t = await read();
    if (re.test(t)) break;
    await app.page.waitForTimeout(500);
  }
  return t;
}

const radio = (app: App, name: string) => app.page.getByRole('radio', { name, exact: true });

/** Choose a status radio and read "Count: N". */
async function countFor(app: App, status: string): Promise<number> {
  await radio(app, status).click();
  await app.sleep(3);
  await expect(radio(app, status), `${status} is selected`).toBeChecked();
  const t = app.page.getByText(/^Count: \d+$/).first();
  await expect(t, '"Count: N" is shown').toBeVisible({ timeout: 30000 });
  return parseInt(/(\d+)$/.exec((await t.innerText()).trim())![1], 10);
}

test('The All status filter can be chosen and a count is shown',
  { tag: ['@TC_CRM_008', '@p2', '@crm', '@pending-approvals'] }, async ({ app }) => {
  app.meta({ id: 'TC_CRM_008', createsData: false });
  await app.useCompany('QA Billing General');
  await os.home(app);
  let toasts: () => Promise<string> = async () => '';

  await test.step('1. Open CRM > Pending Approvals', async () => {
    await openCrmEntry(app, 'Pending Approvals');
    await expect(heading(app, 'Pending Approvals'), 'heading "Pending Approvals"').toBeVisible({ timeout: 60000 });
    toasts = os.watchToasts(app);
  });

  await test.step('2. Click the "All" radio', async () => {
    await app.note('Click the All radio');
    await radio(app, 'All').click();
    await app.sleep(3);
    await expect(radio(app, 'All'), 'the All radio is selected').toBeChecked();
    await expect(radio(app, 'Pending'), 'Pending is cleared').not.toBeChecked();
  });

  await test.step('3. Read the count text and the grid', async () => {
    const all = await countFor(app, 'All');
    const parts = { Pending: await countFor(app, 'Pending'), Approved: await countFor(app, 'Approved'), Reject: await countFor(app, 'Reject') };
    await app.note(`Count All ${all}; Pending ${parts.Pending}, Approved ${parts.Approved}, Reject ${parts.Reject}`);
    expect(all, '"Count: N" under All = the rows of every status (0 allowed)').toBe(parts.Pending + parts.Approved + parts.Reject);
    await countFor(app, 'All');
    expect(await toasts(), 'no error').not.toMatch(/error|exception|went wrong|failed/i);
  });

  await os.home(app);
});
