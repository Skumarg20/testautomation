/**
 * Setup: create the QA trade organisations a login is missing (21-Dec-2026, login 2 has no Computer Hardware and no
 * Automobile organisation; the sheet's MCAU cases say "repeat in QA Computer Hardware (type 19)" / "QA Automobile").
 *
 * Through the UI: Organisation List (/user-company) > Create/F2 > CreateCompanyMasterComponent (code KB:
 * company-and-platform-masters.md 3.4, masters_admin.yaml): Company Name (compname, required, min 5), Country (default
 * India), State (#ddlstate, required), Business Type (select formcontrolname bustype, required; lookup 1001 filtered
 * to 5, 13, 3, 17, 2, 8, 12, 19: 2 = Automobile, 19 = Computer Hardware), Financial Year (prefilled). Save ->
 * Company/CheckDuplicateData -> POST Company/Save.
 * An organisation that is already in the Organisation List is NOT created again. After a save the new organisation
 * is opened from the list and its header must show the name.
 *
 * Env: SETUP_ORGS="QA Computer Hardware=Computer Hardware;QA Automobile=Automobile" (name=business type label; this
 * default when unset), SETUP_STATE (default Uttar Pradesh, the state of the QA companies), SETUP_ADDRESS, SETUP_PIN
 * (Address and Pin Code are mandatory on the live form; default "QA Test Address, Sector 62", 201301), SETUP_DRY=1: open and fill
 * the form, write the form dump, never save.
 * Writes $MB_ARTIFACTS (or test-results/setup)/create_orgs.json and screenshots.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Page, Response } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import { settings } from '../../lib/config';
import { safeWait } from '../../lib/settle';
import * as qa from '../../lib/qaCompany';
import { appMessages } from '../../lib/safety';

const norm = (t: string) => String(t ?? '').split(/\s+/).filter(Boolean).join(' ');
const OUT = process.env.MB_ARTIFACTS || path.join('test-results', 'setup');
const DRY = process.env.SETUP_DRY === '1';
const STATE = norm(process.env.SETUP_STATE || 'Uttar Pradesh');
const ADDRESS = norm(process.env.SETUP_ADDRESS || 'QA Test Address, Sector 62');
const PIN = norm(process.env.SETUP_PIN || '201301');
const ORGS: [string, string][] = String(process.env.SETUP_ORGS || 'QA Computer Hardware=Computer Hardware;QA Automobile=Automobile')
  .split(';').map((p) => p.split('=').map(norm) as [string, string]).filter(([n, b]) => n && b);

async function shot(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: path.join(OUT, `${name}.png`) }).catch(() => undefined);
}

/** Organisation List rows matching `name` exactly (list searched with its box). */
async function listed(page: Page, name: string): Promise<boolean> {
  await page.goto(settings.BASE_URL + '/user-company', { waitUntil: 'domcontentloaded' });
  const cells = page.locator('[role=row] [col-id="compname"]');
  await cells.first().waitFor({ timeout: 90000 });
  for (const t0 = Date.now(); Date.now() - t0 < 60000 && (await cells.count()) <= 1;) await safeWait(page, 300);
  const box = page.locator('input[placeholder^="Search here"]').first();
  if (await box.isVisible().catch(() => false)) {
    await box.fill(name);
    for (const t0 = Date.now(); Date.now() - t0 < 8000;) {
      await safeWait(page, 400);
      if ((await cells.allInnerTexts()).some((t) => norm(t) === name)) return true;
    }
    return false;
  }
  return (await cells.allInnerTexts()).some((t) => norm(t) === name);
}

/** Every visible form control of the open Create form: id, formcontrolname, tag, type, value, invalid, label. */
async function dumpForm(page: Page): Promise<unknown[]> {
  return page.evaluate(`() => [...document.querySelectorAll('input, select, textarea, ng-select, [formcontrolname]')]
    .filter(e => e.offsetParent !== null)
    .map(e => {
      const lab = e.closest('div') && e.closest('div').parentElement ? (e.closest('div').parentElement.querySelector('label') || {}).innerText : '';
      return { tag: e.tagName.toLowerCase(), id: e.id, fcn: e.getAttribute('formcontrolname'), type: e.getAttribute('type'),
        value: (e.value !== undefined ? String(e.value) : '').slice(0, 60), invalid: /ng-invalid/.test(e.className || ''),
        label: String(lab || '').trim().slice(0, 40),
        options: e.tagName === 'SELECT' ? [...e.options].map(o => o.value + ':' + o.text.trim()).slice(0, 30) : undefined };
    })`) as Promise<unknown[]>;
}

/** The State lookup: a native select, an ng-select, or a typeahead input. */
async function pickState(page: Page, state: string): Promise<string> {
  const st = page.locator('#ddlstate, [formcontrolname="modelState"], [formcontrolname="statelinkid"]').first();
  if (!(await st.count())) return 'no state field';
  const tag = await st.evaluate((e) => e.tagName.toLowerCase());
  if (tag === 'select') {
    const labels = (await st.locator('option').allInnerTexts()).map(norm);
    const hit = labels.find((l) => l.toLowerCase() === state.toLowerCase()) || labels.find((l) => l.toLowerCase().includes(state.toLowerCase()));
    if (!hit) return `state ${state} not in the list`;
    await st.selectOption({ label: hit });
    return `select ${hit}`;
  }
  const input = tag === 'input' ? st : st.locator('input').first();
  // marg-autocomplete (live 21-Dec-2026): focus is taken back to Address for a moment after the form loads, so the
  // field is clicked until it keeps the focus, then typed key by key; the list's option is clicked
  for (let i = 0; i < 5; i++) {
    await input.click();
    await safeWait(page, 1200);
    if (await input.evaluate((e) => e === document.activeElement)) break;
  }
  await input.press('Control+a');
  for (const k of state) await page.keyboard.press(k === ' ' ? 'Space' : k);
  await safeWait(page, 2000);
  await shot(page, 'state_typed');
  const opt = page.locator('xpath=//marg-autocomplete//*[self::li or self::button or @role="option"]').filter({ hasText: state }).first();
  if (await opt.isVisible().catch(() => false)) { await opt.click(); await safeWait(page, 800); return `picked ${state}`; }
  await input.press('Enter');
  await safeWait(page, 800);
  return `typed ${state} + Enter`;
}

test('Setup: create the missing QA trade organisations (QA Computer Hardware type 19, QA Automobile type 2) → Organisation List > Create/F2 → name, state, business type → Save → org opens with its name in the header',
  { tag: ['@setup', '@company-create'] }, async ({ app }) => {
  test.setTimeout(20 * 60_000);
  const page = app.page;
  fs.mkdirSync(OUT, { recursive: true });
  const result: Record<string, unknown> = { dry: DRY, state: STATE, orgs: {} as Record<string, unknown> };
  const save = () => fs.writeFileSync(path.join(OUT, 'create_orgs.json'), JSON.stringify(result, null, 2), 'utf-8');
  const orgs = result.orgs as Record<string, Record<string, unknown>>;
  const calls: { url: string; status: number; body: string }[] = [];
  page.on('response', async (r: Response) => {
    if (!/\/company\/(save|checkduplicatedata)\b/i.test(r.url())) return;
    let body = '';
    try { body = (await r.text()).slice(0, 600); } catch { /* none */ }
    calls.push({ url: r.url().split('?')[0], status: r.status(), body });
  });

  for (const [name, bus] of ORGS) {
    const rec: Record<string, unknown> = { bustype: bus };
    orgs[name] = rec;
    await test.step(`${name}: is it in the Organisation List?`, async () => {
      rec.existed = await listed(page, name);
      save();
    });
    if (rec.existed) {
      console.log(`  [setup] ${name} is already in the Organisation List: not created`);
    } else {
      await test.step(`${name}: Create/F2, fill name, state, business type ${bus}`, async () => {
        await app.click('xpath=(//button[contains(normalize-space(),"Create")])[1]', { note: 'Create/F2' });
        // live 21-Dec-2026: Create/F2 first opens "Clone Organisation" (Add New Organization | Clone Organization)
        const addNew = page.getByRole('button', { name: 'Add New Organization' });
        await addNew.waitFor({ state: 'visible', timeout: 20000 }).catch(() => undefined);
        await addNew.waitFor({ state: 'visible', timeout: 15000 }).catch(() => undefined);   // the chooser can come late
        if (await addNew.isVisible().catch(() => false)) await app.click('xpath=//button[normalize-space()="Add New Organization"]', { note: 'Add New Organization' });
        const nameBox = page.locator('#txtcompname, [formcontrolname="compname"]').first();
        await nameBox.waitFor({ state: 'visible', timeout: 60000 }).catch(async (e) => { await shot(page, `no_create_form_${name.replace(/\W+/g, '_')}`); throw e; });
        await safeWait(page, 1500);
        rec.formBefore = await dumpForm(page);
        await nameBox.fill(name);
        await nameBox.press('Tab');
        const bt = page.locator('select[formcontrolname="bustype"]').first();
        await bt.waitFor({ state: 'visible', timeout: 15000 });
        const labels = (await bt.locator('option').allInnerTexts()).map(norm);
        const hit = labels.find((l) => l.toLowerCase() === bus.toLowerCase()) || labels.find((l) => l.toLowerCase().startsWith(bus.toLowerCase()));
        expect(hit, `business type "${bus}" is offered (${labels.join(' | ')})`).toBeTruthy();
        await bt.selectOption({ label: hit! });
        rec.bustypeValue = await bt.inputValue();
        await page.locator('#txtaddress1').fill(ADDRESS);
        rec.state = await pickState(page, STATE);
        rec.stateValue = await page.locator('#ddlstate').inputValue().catch(() => '');
        // live 21-Dec-2026: picking the State empties Pin Code, so the pin is typed after it
        const pin = page.locator('#txtpincode');
        await pin.click();
        await pin.fill('');
        await pin.pressSequentially(PIN, { delay: 50 });
        await pin.press('Tab');
        await safeWait(page, 800);
        expect(await pin.inputValue(), 'Pin Code keeps its value').toBe(PIN);
        expect(await page.locator('#ddlstate').inputValue(), 'State keeps its value').toBe(STATE);
        await safeWait(page, 1000);
        rec.formAfter = await dumpForm(page);
        await shot(page, `${name.replace(/\s+/g, '_')}_filled`);
        save();
      });
      if (DRY) {
        await page.keyboard.press('Escape');
        await safeWait(page, 1000);
        continue;
      }
      await test.step(`${name}: Save; MargBooks answers Company/Save`, async () => {
        const n0 = calls.length;
        const btn = page.locator('button').filter({ hasText: /^\s*(F10\s*)?Save\s*$/i }).first();
        if (await btn.isVisible().catch(() => false)) await btn.click(); else await page.keyboard.press('F10');
        for (const t0 = Date.now(); Date.now() - t0 < 60000;) {
          await safeWait(page, 1000);
          if (calls.slice(n0).some((c) => /\/company\/save/i.test(c.url))) break;
          // a confirmation (Yes / OK) before the save
          const yes = page.locator('.modal.show button, .swal2-popup button, .modal-dialog button').filter({ hasText: /^\s*(Yes|OK|Ok)\s*$/ }).first();
          if (await yes.isVisible().catch(() => false)) await yes.click().catch(() => undefined);
        }
        await safeWait(page, 2500);
        rec.calls = calls.slice(n0);
        rec.messages = await appMessages(page).catch(() => []);
        rec.formAtSave = await dumpForm(page).catch(() => []);
        await shot(page, `${name.replace(/\s+/g, '_')}_saved`);
        save();
        const sv = calls.slice(n0).find((c) => /\/company\/save/i.test(c.url));
        expect(sv, `Company/Save was sent (messages: ${JSON.stringify(rec.messages)})`).toBeTruthy();
        expect(sv!.status, `Company/Save answered ${sv!.status}: ${sv!.body}`).toBe(200);
      });
    }
    if (DRY) continue;
    await test.step(`${name}: open it from the Organisation List; the header shows the name`, async () => {
      expect(await listed(page, name), `${name} is in the Organisation List`).toBe(true);
      await qa.switchCompany(page, name, true);
      rec.header = await qa.current(page);
      await shot(page, `${name.replace(/\s+/g, '_')}_opened`);
      save();
      expect(rec.header, 'the header shows the new organisation').toBe(name);
    });
  }
  save();
});
