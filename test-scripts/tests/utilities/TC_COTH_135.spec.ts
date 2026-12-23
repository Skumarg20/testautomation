// TC_COTH_135: Header shows Pur. Import, Ticket, Help, Settings, Notification, Shortcut, History icons and the company/books year   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Header facts used: the company block is #dropdownMenuLink / #txtheadercompname ("QA Chemist (QACH) Books From ..."
// - lib/qaCompany.ts current()); the Settings icon is a#aControlRoomSetting (TC_CMAS_231, passed). The other icons were
// never recorded: their labels are read as a user does - the tooltip on hover - plus their title / aria-label.
// Books year: "Books From dd-mm-yyyy to dd-mm-yyyy" must be one Indian financial year (01-04-Y to 31-03-Y+1).
// QUESTION: the sheet says "matching the financial year chosen at login"; the test login does not choose a year, so
// the dates are checked to be one whole financial year that contains or precedes today, not a chosen one.
// QUESTION: TC_COTH_136 says the Drug Helpline icon in a non-pharma company is a PO decision; this sheet says "Drug
// Helpline only for chemist/pharma" - asserted as written (absent in QA GST Billing General, present in QA Chemist).
// Companies: QA GST Billing General (os.COMPANY, the sheet's QA Billing General), repeated in QA Chemist.
// Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const ICONS: [string, RegExp][] = [
  ['Pur. Import', /^pur\.?\s*import$/i], ['Ticket', /^ticket$/i], ['Help', /^help$/i], ['Settings', /^settings?$/i],
  ['Notification', /^notifications?$/i], ['Shortcut', /^shortcuts?( keys?)?$/i], ['History', /^(recent )?history$/i],
];
const DRUG = /^drug helpline$/i;

/** Labels of the header icons, left to right: title / aria-label / tooltip shown on hover (top 90 px of the page). */
async function headerLabels(app: App): Promise<string[]> {
  const page = app.page;
  const n = await page.evaluate(() => {
    document.querySelectorAll('[data-qa-hdr]').forEach((e) => e.removeAttribute('data-qa-hdr'));
    const els = ([...document.querySelectorAll('a, button, i, img, svg, span[role=button], li')] as HTMLElement[])
      .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= 90 && r.left > window.innerWidth * 0.3; })
      .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
    els.forEach((e, i) => e.setAttribute('data-qa-hdr', String(i)));
    return els.length;
  });
  const out: string[] = [];
  for (let i = 0; i < Math.min(n, 40); i++) {
    const el = page.locator(`[data-qa-hdr="${i}"]`).first();
    const own = await el.evaluate((e) => [e.getAttribute('title'), e.getAttribute('aria-label'), e.getAttribute('data-original-title'),
      e.querySelector('title')?.textContent, (e as HTMLElement).innerText].map((x) => (x || '').replace(/\s+/g, ' ').trim()).filter((x) => x && x.length < 40)).catch(() => [] as string[]);
    await el.hover({ timeout: 2000 }).catch(() => undefined);
    await page.waitForTimeout(400);
    const tip = await page.locator('ngb-tooltip-window, .tooltip, [role=tooltip], .mat-tooltip, .mdc-tooltip').allInnerTexts().catch(() => [] as string[]);
    for (const x of [...own, ...tip.map((t) => t.replace(/\s+/g, ' ').trim())]) if (x && !out.includes(x)) out.push(x);
  }
  await page.mouse.move(600, 400);
  await app.note(`header labels (left to right): ${JSON.stringify(out)}`);
  return out;
}

/** The company block: "<Company Name> (<CODE>) Books From dd-mm-yyyy to dd-mm-yyyy". */
async function companyBlock(app: App): Promise<string> {
  const t = (await app.page.locator('#dropdownMenuLink, #txtheadercompname').first().innerText({ timeout: 10000 })).replace(/\s+/g, ' ').trim();
  await app.note(`company block: ${t}`);
  return t;
}

function checkBooks(block: string, company: string): void {
  const m = /^(.+?)\s*\(([^()]+)\)\s*Books From (\d{2})-(\d{2})-(\d{4}) to (\d{2})-(\d{2})-(\d{4})$/.exec(block);
  expect(m, `header reads '${company} (CODE) Books From dd-mm-yyyy to dd-mm-yyyy'`).not.toBeNull();
  expect(m![1].trim(), 'company name in the header').toBe(company);
  expect(m![2].trim(), 'company code in brackets').not.toBe('');
  expect(`${m![3]}-${m![4]}`, 'books start on 01-04 (financial year)').toBe('01-04');
  expect(`${m![6]}-${m![7]}`, 'books end on 31-03 (financial year)').toBe('31-03');
  expect(Number(m![8]), 'the books period is ONE financial year').toBe(Number(m![5]) + 1);
  const fyStart = new Date(Number(m![5]), 3, 1);
  expect(fyStart.getTime() <= Date.now(), 'the selected financial year has started (not a future year)').toBe(true);
}

test('Header shows Pur. Import, Ticket, Help, Settings, Notification, Shortcut, History icons and the company/books year',
  { tag: ['@TC_COTH_135', '@p2', '@utilities', '@header'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_135', createsData: false });

  for (const [company, pharma] of [[os.COMPANY, false], ['QA Chemist', true]] as [string, boolean][]) {
    let block = '';
    let labels: string[] = [];

    await test.step(`1. Log in and open the company (${company})`, async () => {
      await app.useCompany(company);
      await os.home(app);
    });

    await test.step('2. Read the company block at the top: company name with code in brackets', async () => {
      block = await companyBlock(app);
      expect(block, 'company name with the code in brackets').toMatch(new RegExp(`^${company.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\([^()]+\\)`));
    });

    await test.step("3. Read the 'Books From dd-mm-yyyy to dd-mm-yyyy' text", async () => {
      expect(block, "'Books From dd-mm-yyyy to dd-mm-yyyy'").toMatch(/Books From \d{2}-\d{2}-\d{4} to \d{2}-\d{2}-\d{4}/);
    });

    await test.step('4. Hover each header icon and read its label, left to right', async () => {
      labels = await headerLabels(app);
      await app.screenshot(`TC_COTH_135_${pharma ? 'chemist' : 'billing'}`);
      for (const [name, re] of ICONS) expect(labels.some((l) => re.test(l)), `header icon '${name}'`).toBe(true);
      await expect(app.page.locator('#aControlRoomSetting').first(), 'Settings icon (gear) in the header').toBeVisible();
      expect(labels.some((l) => /^other apps$/i.test(l)), "header icon 'Other Apps'").toBe(true);
      expect(labels.some((l) => DRUG.test(l)), `Drug Helpline ${pharma ? 'shown (chemist company)' : 'not shown (non-pharma company)'}`).toBe(pharma);
    });

    await test.step('5. Compare the books dates with the financial year chosen at login', async () => {
      checkBooks(block, company);
    });
  }

  await os.home(app);
});
