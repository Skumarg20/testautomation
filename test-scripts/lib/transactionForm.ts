/**
 * An open transaction form (Sale Bill, Purchase Bill, Return, Challan ...): backend/pages/transaction_form.py,
 * backend/pages/lookup.py, backend/pages/form_profile.py and the barcode line of backend/pages/sale_bill_page.py.
 *
 * Field ids carry the form's tab number (txtLedgerName27, btnEsc27): the suffix is found at run time from the
 * first VISIBLE anchor field, so the visible tab's form is the one worked on.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Locator, Page } from '@playwright/test';
import { LIB_DIR, settings } from './config';
import { FormNotOpen, LookupFailed, SaveBlocked } from './errors';
import { FORM_SUFFIX_JS, PROBE_JS, TOTALS_JS } from './js';
import { dismissModal, forceCloseModal, guardedClick, readModal, safeClear } from './safety';
import { safeWait, settle } from './settle';
import { quickRows, normLabel } from './controlRoom';

const ANCHORS = ['txtLedgerName', 'btnSave', 'txtentryNo', 'txtbillDate'];
const BILL_NO = "[id^='txtentryNo'], input[formcontrolname='entryNo']";

const vis = async (loc: Locator) => {
  try {
    return (await loc.count()) > 0 && (await loc.first().isVisible());
  } catch {
    return false;
  }
};

export class TransactionForm {
  private suffixCache: string | null = null;
  constructor(readonly page: Page) {}

  /** TransactionForm.refresh: find the suffix again (a new tab may be open); FormNotOpen when no form. */
  async refresh(): Promise<string> {
    const got = (await this.page.evaluate(FORM_SUFFIX_JS, ANCHORS)) as string | null;
    if (!got) throw new FormNotOpen(`Transaction form khula hi nahi (koi txtLedgerName/btnSave nahi mila).\nURL: ${this.page.url().split('?')[0]}`);
    this.suffixCache = got;
    return got;
  }

  async f(base: string): Promise<Locator> {
    const s = this.suffixCache ?? (await this.refresh());
    return this.page.locator(`#${base}${s}`);
  }

  /** TransactionForm.clear_popups: up to 3 rounds of #btn-Close / Bill Details OK / dismiss / force close. */
  async clearPopups(): Promise<number> {
    let n = 0;
    for (let i = 0; i < 3; i++) {
      const m = await readModal(this.page);
      if (!m) break;
      const text = (m.text || '').toLowerCase();
      try {
        const b = this.page.locator('#btn-Close').first();
        if (await b.isVisible()) {
          await guardedClick(b, 'modal#btn-Close', false, { timeout: 2500 });
          await safeWait(this.page, 700);
          n++;
        }
      } catch {
        /* ignore */
      }
      if (text.includes('bill details') || text.includes('returns of bills')) {
        try {
          await guardedClick(this.page.locator('#ok').first(), 'modal.ok', false, { timeout: 2500 });
          await safeWait(this.page, 900);
          n++;
          continue;
        } catch {
          /* ignore */
        }
      }
      if ((await dismissModal(this.page)) || (await forceCloseModal(this.page))) {
        n++;
        await safeWait(this.page, 700);
      } else break;
    }
    return n;
  }

  /** TransactionForm.close: its Esc button (or Escape), then "data will be lost" -> Yes. Never saves. */
  async close(): Promise<void> {
    try {
      await guardedClick((await this.f('btnEsc')).first(), 'form.close', false, { timeout: 3000 });
    } catch {
      await this.page.keyboard.press('Escape');
    }
    await safeWait(this.page, 1000);
    await dismissModal(this.page);
    await safeWait(this.page, 800);
    this.suffixCache = null;
  }

  // ---------------------------------------------------------------- header

  /** TransactionForm.set_party: lookup pick, then the field must show the party asked for (2 tries). */
  async setParty(name: string): Promise<void> {
    const el = this.page.locator(formFields().party.sel).first();
    let got: string | null = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      await lookupPick(this.page, el, name, 'party');
      await this.clearPopups();
      got = await fieldText(el);
      if (got === null || sameParty(name, got)) return;
      await safeWait(this.page, 500);
    }
    let why = "Check the name in this company's ledger list.";
    try {
      const ask = ((await quickRows(this.page)) ?? []).filter((r) => normLabel(r.label) === normLabel('Ask Party in Retail Billing')).map((r) => r.value);
      if (ask.some((v) => String(v ?? '').trim().toLowerCase() === "don't ask")) {
        why = "This company has Control Room 'Ask Party in Retail Billing = Don't Ask': the app does not open the party list and the bill always goes to Cash Account. Add the precondition 'Setting: Ask Party in Retail Billing = Ask' to the test, or run it in a company where it is Ask.";
      }
    } catch {
      /* ignore */
    }
    throw new LookupFailed(`Party ${JSON.stringify(name)} was not selected: after picking it the Party field shows ${JSON.stringify(got)}. ${why}`);
  }

  /** TransactionForm.set_bill_discount: str(float(pct)) typed (so "5" -> "5.0"), Tab. */
  async setBillDiscount(pct: number): Promise<void> {
    const el = await this.f('txtbillDiscountPercentage');
    await guardedClick(el, 'form.bill_discount');
    await safeClear(el, this.page);
    await el.pressSequentially(pyFloat(pct), { delay: 40 });
    await el.press('Tab');
    await safeWait(this.page, 800);
  }

  async totals(): Promise<Record<string, number | null>> {
    return (await this.page.evaluate(TOTALS_JS)) as Record<string, number | null>;
  }

  /** form_profile.read(...).has(name): the header field exists, is on screen and not disabled/readonly. */
  async profile(): Promise<{ has: (n: string) => boolean; summary: string }> {
    const spec: Record<string, string> = {};
    for (const [k, v] of Object.entries(formFields())) spec[k] = v.sel;
    let fields: Record<string, { visible: boolean; disabled: boolean } | null> = {};
    try {
      fields = (await this.page.evaluate(PROBE_JS, spec)) as typeof fields;
    } catch {
      fields = {};
    }
    const has = (n: string) => Boolean(fields[n]?.visible && !fields[n]?.disabled);
    const present = Object.keys(fields).filter(has);
    const trade = has('patient_name') || has('doctor_name') || has('mr') ? 'pharma'
      : has('customer_name') ? 'general' : has('party') ? 'wholesale' : 'unknown';
    // NB the Python summary also lists the grid fields (backend/pages/ag_grid.py): not ported, header only
    return { has, summary: `trade=${trade} | header: ${present.join(', ') || '(kuch nahi)'}` };
  }

  // ---------------------------------------------------------------- save (TF:305)

  async save(): Promise<void> {
    if (!settings.ALLOW_DESTRUCTIVE) {
      throw new SaveBlocked('save() roka gaya: ALLOW_DESTRUCTIVE=false.\n  Demo/khaali company pe hi .env me true karna.');
    }
    const page = this.page;
    const before = await this.billNoQuick();
    let printed = false;
    const trace: string[] = [];
    const seenNow = async () => {
      try {
        return String(await page.evaluate(`() => { const a = document.activeElement;
          const m = [...document.querySelectorAll('ngb-modal-window, .modal.show')].filter(x => x.getClientRects().length)
            .map(x => x.innerText.trim().split('\\n')[0]).join('/');
          return (a && (a.id || a.getAttribute('formcontrolname') || a.tagName)) + (m ? ' [' + m + ']' : ''); }`));
      } catch {
        return '?';
      }
    };
    for (let i = 0; i < 8; i++) {
      if ((await vis(page.locator('#BalanceAdjusted'))) || (await this.modalSays('mode of payment'))) {
        trace.push(`${await seenNow()}: Mode Of Payment -> SAVE`);
        for (const sel of ['#btn-Save', ".modal.show button:has-text('SAVE')", "ngb-modal-window button:has-text('SAVE')"]) {
          if (await vis(page.locator(sel))) {
            await guardedClick(page.locator(sel).first(), 'mop.save', true, { timeout: 5000 });
            break;
          }
        }
        await settle(page, 800, 25000);
        continue;
      }
      if (await this.printWindowOpen()) {
        trace.push(`${await seenNow()}: print window = saved`);
        printed = true;
        if (await vis(page.locator('#btn-Close'))) await guardedClick(page.locator('#btn-Close').first(), 'preview.close', true, { timeout: 4000 });
        else await page.keyboard.press('Escape');
        await safeWait(page, 800);
        break;
      }
      if ((await vis(page.locator('#btnYes'))) && (await this.modalSays('allow without bill no'))) {
        trace.push(`${await seenNow()}: Yes`);
        await guardedClick(page.locator('#btnYes').first(), 'form.save_confirm', true, { timeout: 5000 });
        await settle(page, 800, 25000);
        continue;
      }
      if (await vis(page.locator('#btn-Save'))) {
        trace.push(`${await seenNow()}: final Save`);
        await guardedClick(page.locator('#btn-Save').first(), 'form.final_save', true, { timeout: 5000 });
        await settle(page, 800, 25000);
        continue;
      }
      if (await this.savedSince(before)) {
        trace.push('saved');
        break;
      }
      trace.push(`${await seenNow()}: F10`);
      await page.keyboard.press('F10');
      await settle(page, 800, 25000);
      await safeWait(page, 600);
    }
    if (!(printed || (await this.savedSince(before)))) {
      throw new SaveBlocked(`The bill was not saved: the form still shows bill ${before || '(no number)'} with its lines after F10 / Save. A message or a required field may be stopping the save. Rounds: ${trace.join(' | ')}`);
    }
    await this.clearPopups();
  }

  private async modalText(): Promise<string> {
    try {
      const t = await this.page.evaluate(`() => [...document.querySelectorAll('ngb-modal-window, .modal.show, .swal2-popup')]
        .filter(m => m.getClientRects().length).map(m => m.innerText).join(' ')`);
      return String(t).toLowerCase().split(/\s+/).join(' ');
    } catch {
      return '';
    }
  }

  private async modalSays(words: string): Promise<boolean> {
    return (await this.modalText()).includes(words);
  }

  private async printWindowOpen(): Promise<boolean> {
    const low = await this.modalText();
    if (low.includes('select format') || /\bprint\b/.test(low)) return true;
    const fmt = this.page.getByText('Select Format', { exact: false });
    const n = Math.min(await fmt.count(), 5);
    for (let i = 0; i < n; i++) if (await fmt.nth(i).isVisible()) return true;
    return false;
  }

  private async billNoQuick(): Promise<string> {
    try {
      const el = this.page.locator(BILL_NO).first();
      return (await el.count()) ? (await el.inputValue({ timeout: 1500 })).trim() : '';
    } catch {
      return '';
    }
  }

  private async savedSince(before: string): Promise<boolean> {
    try {
      const msg = this.page.getByText(/(saved|updated) successfully/i);
      const n = Math.min(await msg.count(), 5);
      for (let i = 0; i < n; i++) if (await msg.nth(i).isVisible()) return true;
    } catch {
      /* ignore */
    }
    const now = await this.billNoQuick();
    if (before && now && now !== before) return true;
    try {
      if (!(await this.page.locator(BILL_NO).count())) return true;
    } catch {
      /* ignore */
    }
    return false;
  }

  // ---------------------------------------------------------------- barcode line (SB:162)

  /** SaleBillPage.add_by_barcode: barcode cell of line 0, Enter, take a batch window, then qty / rate. */
  async addByBarcode(barcode: string, qty: number | null = 1, rate: number | null = null, row = 0): Promise<void> {
    const page = this.page;
    await page.mouse.move(900, 300).catch(() => undefined);
    await safeWait(page, 250);
    const bc = page.locator(`#txt-tmp_barcode-${row}`).first();
    await bc.waitFor({ state: 'visible', timeout: 10000 });
    await guardedClick(bc, `grid.barcode[${row}]`, true);
    await safeClear(bc, page);
    await bc.pressSequentially(String(barcode), { delay: 40 });
    await bc.press('Enter');
    await settle(page);
    await this.afterPick();
    if (qty !== null && !(await this.editCell(row, ['unitToEnteredValue', 'quantity'], qty))) {
      throw new FormNotOpen('The quantity cell of the line did not open.');
    }
    await this.editCell(row, ['salePurchaseRate'], rate);
    await settle(page);
  }

  private async afterPick(): Promise<void> {
    await safeWait(this.page, 800);
    for (let i = 0; i < 3; i++) {
      const modal = this.page.locator('ngb-modal-window, .modal.show');
      let text = '';
      try {
        if (!((await modal.count()) && (await modal.last().isVisible()))) return;
        text = (await modal.last().innerText({ timeout: 2000 })).toLowerCase();
      } catch {
        return;
      }
      const isBatch = text.includes('batch') || (await modal.last().locator('[col-id="batchName"], [col-id="BatchName"]').count()) > 0;
      if (!isBatch) return;
      await this.page.keyboard.press('Enter');
      await safeWait(this.page, 900);
    }
  }

  private async editCell(row: number, cols: string[], value: number | null): Promise<boolean> {
    if (value === null || value === undefined) return false;
    const page = this.page;
    let inp: Locator | null = null;
    for (const col of cols) {
      const loc = page.locator(`#txt-${col}-${row}`);
      if (await vis(loc)) { inp = loc.first(); break; }
    }
    if (!inp) {
      for (const col of cols) {
        const cell = page.locator(`[role="row"][row-index="${row}"] [col-id="${col}"]`);
        if (await vis(cell)) {
          await guardedClick(cell.first(), `grid.${col}[${row}]`, true);
          await safeWait(page, 400);
          const loc = page.locator(`#txt-${col}-${row}`);
          if (await vis(loc)) { inp = loc.first(); break; }
        }
      }
    }
    if (!inp) return false;
    const text = pyNum(value);
    try {
      await inp.evaluate((e: HTMLInputElement) => { e.focus(); if (e.select) e.select(); });
      await safeWait(page, 150);
      await inp.evaluate((e: HTMLInputElement) => { if (e.select) e.select(); });
    } catch {
      await inp.press('Control+a');
    }
    await inp.pressSequentially(text, { delay: 40 });
    try {
      const got = await inp.inputValue();
      const g = parseFloat(String(got ?? '').replace(/[^\d.-]/g, ''));
      if (!(Math.abs(g - value) < 1e-9)) {
        await inp.press('End');
        for (let i = 0; i < (got ?? '').length + 2; i++) await inp.press('Backspace');
        await inp.pressSequentially(text, { delay: 40 });
      }
    } catch {
      /* ignore */
    }
    await inp.press('Enter');
    await safeWait(page, 350);
    return true;
  }
}

/** Python str(float(x)): 5 -> "5.0", 2.5 -> "2.5". */
export const pyFloat = (n: number) => (Number.isInteger(n) ? `${n}.0` : String(n));
/** The Python add_barcode passes float(qty): str(2.0) = "2.0" is what gets typed. */
const pyNum = pyFloat;

let FIELDS: Record<string, { sel: string; label: string }> | null = null;
export function formFields(): Record<string, { sel: string; label: string }> {
  if (!FIELDS) FIELDS = (JSON.parse(fs.readFileSync(path.join(LIB_DIR, 'data', 'form_fields.json'), 'utf-8')) as { fields: typeof FIELDS }).fields;
  return FIELDS!;
}

async function fieldText(el: Locator): Promise<string | null> {
  let v: string;
  try {
    v = await el.inputValue({ timeout: 2000 });
  } catch {
    try {
      v = await el.innerText({ timeout: 2000 });
    } catch {
      return null;
    }
  }
  return String(v ?? '').split(/\s+/).filter(Boolean).join(' ');
}

function sameParty(want: string, got: string): boolean {
  const n = (t: string) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, '');
  const w = n(want);
  const g = n(got);
  return !!w && !!g && (w.includes(g) || g.includes(w));
}

// ---------------------------------------------------------------- lookup.pick (LK:33)

const SEARCH_BOX = 'input#SearchBox';
const OPTION_SELECTORS = [
  'ngb-modal-window [col-id="LedgerName"]', 'ngb-modal-window [col-id="ledgerName"]', 'ngb-modal-window [col-id="Name"]',
  'ngb-modal-window [col-id="Product"]', 'ngb-modal-window [role="row"] [col-id]', '.modal.show [role="row"] [col-id]',
  '[col-id="LedgerName"]', '[col-id="Name"]',
];

/** lookup.pick: click the field -> Space -> #SearchBox -> type -> click the matching row. */
export async function lookupPick(page: Page, field: Locator, value: string, what = 'value', timeoutMs = 8000): Promise<string> {
  await dismissModal(page);
  await page.mouse.move(900, 300).catch(() => undefined);
  const box = page.locator(SEARCH_BOX).first();
  let already = false;
  try {
    already = await box.isVisible();
  } catch {
    already = false;
  }
  if (!already) {
    await guardedClick(field, `lookup:${what}`);
    await safeWait(page, 300);
    await field.press('Space');
    await safeWait(page, 500);
  }
  try {
    await box.waitFor({ state: 'visible', timeout: timeoutMs });
  } catch (e) {
    try {
      await safeClear(field, page);
      await field.pressSequentially(value, { delay: 50 });
      await settle(page);
      await field.press('Enter');
      await settle(page);
      return value;
    } catch {
      throw new LookupFailed(`'${what}' ke liye na search popup aaya na seedha type hua: ${(e as Error).message.split('\n')[0]}`);
    }
  }
  await guardedClick(box, `lookup.search:${what}`, true);
  await safeClear(box, page);
  await box.pressSequentially(value, { delay: 60 });
  await settle(page);
  await safeWait(page, 600);
  const chosen = await clickOption(page, value);
  if (!chosen) throw new LookupFailed(`'${value}' lookup list me nahi mila (${what}).\n  Ya to ye naam maujood nahi, ya spelling alag hai.`);
  await settle(page);
  return chosen;
}

async function clickOption(page: Page, value: string): Promise<string | null> {
  const low = value.toLowerCase();
  for (const sel of OPTION_SELECTORS) {
    try {
      const loc = page.locator(sel);
      const n = Math.min(await loc.count(), 40);
      for (let i = 0; i < n; i++) {
        const cell = loc.nth(i);
        const txt = (await cell.innerText()).trim();
        if (txt && txt.toLowerCase().includes(low)) {
          if (!(await cell.isVisible())) continue;
          await guardedClick(cell, `option:${txt.slice(0, 20)}`, true, { timeout: 4000 });
          await safeWait(page, 400);
          if (await page.locator(SEARCH_BOX).first().isVisible()) await page.keyboard.press('Enter');
          return txt;
        }
      }
    } catch {
      continue;
    }
  }
  try {
    const opt = page.getByText(value, { exact: false }).first();
    await opt.waitFor({ state: 'visible', timeout: 2500 });
    await guardedClick(opt, `option:${value.slice(0, 20)}`, true, { timeout: 3000 });
    if (await page.locator(SEARCH_BOX).first().isVisible()) await page.keyboard.press('Enter');
    return value;
  } catch {
    return null;
  }
}
