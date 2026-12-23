// TC_CRM_017: Esc Close asks "Are you sure you want to close?"   (P2)
// Source: test-cases/library/crm.yaml (title, priority) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none (the screen is only opened and closed). Settings: Control Room 'Loyalty Management' = Yes (precondition;
// tenant-wide; the fixture puts it back).
// Data notes: LY-05 LIVE (test_loyalty_setup.py::test_closing_loyalty_setup_asks_for_confirmation); the confirmation is
// div.active.modal-new with #btnYes / #btnNo (pages/accounting/confirmation.py).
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
// ---------------------------------------------------------------- local helpers (Loyalty Setup)
// Screen: CRM > Loyalty Management System -> /crm/loyalty/create-loyalty, h1 "Loyalty Setup" (seen live 09-Oct-2026 on a
// garments company: ai-projects e2e/specs/crm-module.md, pages/crm/loyalty_setup.py). Labelled textboxes / comboboxes
// Point Apply on, Point Redeem Rate, Point Round Off, Point Calculation Method, Rs., Point, Minimum Amount, Minimum Points
// Required, Maximum Points Avail, OTP Required; buttons "F10 Save" (no setup yet) / "F10 Update", "Esc Close", "Back".
// The Rs. box has a decimal input mask: fill('') and Ctrl+A + Backspace leave the value; Backspace key by key empties it.
// Toast texts are lower case in the DOM (capitalised by CSS): compared case-blind.
const LOYALTY = 'Loyalty Management System';
const UPDATED = /Record Updated Successfully/i;
const SAVED = /Record Saved Successfully/i;
const MISSING = /Please Enter The Required Details!?/i;
const textbox = (app: App, label: string) => app.page.getByRole('textbox', { name: label, exact: true });
const updateBtn = (app: App) => app.page.getByRole('button', { name: 'F10 Update' });
const saveBtn = (app: App) => app.page.getByRole('button', { name: 'F10 Save' });

/** CRM > Loyalty Management System; `loaded`: wait until the saved setup is shown (button "F10 Update", Point filled). */
async function openLoyalty(app: App, loaded = true): Promise<void> {
  await openCrmEntry(app, LOYALTY);
  await expect(heading(app, 'Loyalty Setup'), 'Loyalty opens with heading "Loyalty Setup"').toBeVisible({ timeout: 60000 });
  if (loaded) {
    await expect(updateBtn(app), 'the button reads "F10 Update" (a setup exists)').toBeVisible({ timeout: 60000 });
    await expect(textbox(app, 'Point'), 'the saved Point is shown').not.toHaveValue('', { timeout: 60000 });
  }
  await app.sleep(1);
}

/** Dashboard, then CRM > Loyalty Management System again (the menu does not reload an open screen). */
async function reopenLoyalty(app: App): Promise<void> {
  await os.home(app);
  await openLoyalty(app);
}

const earning = async (app: App) => ({
  rs: (await textbox(app, 'Rs.').inputValue()).trim(),
  point: (await textbox(app, 'Point').inputValue()).trim(),
});

/** Value of a labelled box: a combobox shows its selected option's text, a textbox its value. */
async function boxValue(app: App, label: string): Promise<string> {
  const cb = app.page.getByRole('combobox', { name: label, exact: true }).first();
  if (await cb.count()) {
    return (await cb.evaluate((e) => (e instanceof HTMLSelectElement ? e.selectedOptions[0]?.text ?? '' : (e as HTMLInputElement).value ?? (e as HTMLElement).innerText))).trim();
  }
  return (await textbox(app, label).inputValue()).trim();
}

/** Set a labelled box: a <select> combobox by option text, else the textbox is filled. Fails when neither exists. */
async function setBox(app: App, label: string, value: string): Promise<void> {
  const cb = app.page.getByRole('combobox', { name: label, exact: true }).first();
  if (await cb.count()) {
    await cb.selectOption({ label: value });
  } else {
    const tb = textbox(app, label);
    await expect(tb, `the "${label}" box is on the screen`).toBeVisible();
    await tb.fill(value);
  }
  await app.note(`${label} = ${value}`);
  await app.sleep(0.5);
  const now = await boxValue(app, label);
  // a decimal mask may show 100 as '100.00': numbers are compared as numbers
  if (/^\d+(\.\d+)?$/.test(value) && /^\d+(\.\d+)?$/.test(now)) expect(Number(now), `${label} shows ${value}`).toBe(Number(value));
  else expect(now, `${label} shows ${value}`).toBe(value);
}

/** Click in a box, End, then Backspace once per character until it is empty (the sheet's way). */
async function emptyKeyByKey(app: App, label: string): Promise<void> {
  const tb = textbox(app, label);
  await tb.click();
  await app.page.keyboard.press('End');
  for (let i = (await tb.inputValue()).length; i > 0; i--) await app.page.keyboard.press('Backspace');
  await expect(tb, `${label} is empty`).toHaveValue('');
}

/** Esc Close (or Esc) -> "Are you sure you want to close?" -> Yes: leave the screen without saving. */
async function closeLoyaltyNoSave(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc Close' });
  await app.waitText('Are you sure you want to close?');
  await app.click('#btnYes >> visible=true', { insideModal: true, note: 'Yes' });
  await app.sleep(2);
}

test('Esc Close asks "Are you sure you want to close?"',
  { tag: ['@TC_CRM_017', '@p2', '@crm', '@loyalty'] }, async ({ app }) => {
  app.meta({ id: 'TC_CRM_017', createsData: false });
  await app.useCompany('QA Garment');
  await app.ensureSetting('Loyalty Management = Yes');
  await os.home(app);
  let toasts: () => Promise<string> = async () => '';
  let before = { rs: '', point: '' };

  await test.step('1. Open CRM > Loyalty Management System', async () => {
    await openLoyalty(app, false);
    await app.sleep(4);
    before = await earning(app);
    toasts = os.watchToasts(app);
  });

  await test.step('2. Click "Esc Close" (or press Esc)', async () => {
    await app.click('xpath=//button[normalize-space()="Esc Close"]', { note: 'Esc Close' });
    await app.sleep(1.5);
  });

  await test.step('3. Read the dialog', async () => {
    await expect(app.page.getByText('Are you sure you want to close?').first(), 'a confirmation "Are you sure you want to close?"').toBeVisible({ timeout: 10000 });
    await expect(app.page.locator('#btnYes >> visible=true'), 'with Yes').toHaveCount(1);
    await expect(app.page.locator('#btnNo >> visible=true'), 'and No').toHaveCount(1);
  });

  await test.step('4. Click No', async () => {
    await app.click('#btnNo >> visible=true', { insideModal: true, note: 'No' });
    await app.sleep(1.5);
    await expect(heading(app, 'Loyalty Setup'), 'No keeps the Loyalty Setup screen open').toBeVisible();
    await expect(app.page.getByText('Are you sure you want to close?'), 'the dialog is gone').toHaveCount(0);
  });

  await test.step('5. Click "Esc Close" again and click Yes', async () => {
    await app.click('xpath=//button[normalize-space()="Esc Close"]', { note: 'Esc Close' });
    await app.waitText('Are you sure you want to close?');
    await app.click('#btnYes >> visible=true', { insideModal: true, note: 'Yes' });
    await app.sleep(2);
    await expect(heading(app, 'Loyalty Setup'), 'Yes closes the screen').toHaveCount(0);
    expect(await toasts(), 'nothing is saved (no Saved / Updated toast)').not.toMatch(/Record (Saved|Updated) Successfully/i);
    await openLoyalty(app, false);
    await app.sleep(4);
    expect(await earning(app), 'nothing is saved: Rs. and Point as before').toEqual(before);
    await closeLoyaltyNoSave(app);
  });

  await os.home(app);
});
