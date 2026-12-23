// TC_PROBE_CR2: read-only probe of the Control Room screen for the "control room 2" sheet (FE_CR_017..055), login 2.
// Saves nothing: every Esc on the Control Room is answered "Don't Save". Prints what it sees (console) for the specs.
import { test } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';
import { CONFIG_FIELDS_JS } from '../../lib/js';

const say = (k: string, v: unknown) => console.log(`PROBE ${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);

test('Probe Control Room facts → QA GST Chemist → rows, text boxes, Configure windows, History, sale bill gear', { tag: ['@TC_PROBE_CR2'] }, async ({ app }) => {
  test.setTimeout(1_200_000);
  app.meta({ id: 'TC_PROBE_CR2', createsData: false });
  await app.useCompany('QA GST Chemist', { noBaseline: true });
  const page = app.page;
  const leave = async () => {
    for (let i = 0; i < 3 && (await page.locator('ngb-modal-window').count()); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(800); }
    await page.keyboard.press('Escape');
    await page.waitForTimeout(1200);
    const ds = page.locator(ui.DONT_SAVE_BTN.replace(/^xpath=/, 'xpath='));
    if (await ds.count().catch(() => 0)) await ds.first().click().catch(() => undefined);
    await page.waitForTimeout(2000);
  };
  try {
    await ui.openControlRoom(app);
    say('tabs', await page.evaluate(() => [...document.querySelectorAll('a')].filter((a) => a.getClientRects().length && !/^menu/.test(a.id))
      .map((a) => (a as HTMLElement).innerText.trim()).filter((t) => t && t.length < 40).slice(0, 60)));
    const sel = await page.evaluate(() => {
      const ids = ['ddl4513', 'ddl4514', 'ddl4200', 'ddl5097', 'ddl801', 'ddl803', 'ddl805', 'ddl807', 'ddl502', 'ddl3063', 'ddl4193', 'ddl4334', 'ddl3090', 'ddl3022', 'ddl3053', 'ddl6006', 'ddl7033', 'ddl6010', 'ddl2005', 'ddl4342', 'ddl3042', 'ddl3054', 'ddl1014', 'ddl3079', 'ddl3014', 'ddl56', 'ddl116', 'ddl166'];
      return ids.map((id) => {
        const s = document.getElementById(id) as HTMLSelectElement | null;
        if (!s) return `${id}: -`;
        return `${id}: '${s.options[s.selectedIndex]?.text ?? ''}' vis=${!!s.getClientRects().length} [${[...s.options].map((o) => o.text).join('/')}]`;
      });
    });
    say('selects', sel);
    say('selectCount', await page.locator('select').count());
    // every text box of the panel with its row text (caption settings)
    say('textboxes', await page.evaluate(() => [...document.querySelectorAll('input[type=text], input:not([type])')]
      .filter((e) => (e as HTMLElement).getClientRects().length || true)
      .map((e) => {
        const i = e as HTMLInputElement;
        let r: HTMLElement | null = i; let t = '';
        for (let k = 0; k < 4 && r?.parentElement; k++) { r = r.parentElement; t = (r.innerText || '').replace(/\s+/g, ' ').trim(); if (t) break; }
        return `${i.id || i.getAttribute('formcontrolname') || i.name || '?'}|${i.placeholder}|val='${i.value}'|row='${t.slice(0, 60)}'`;
      }).slice(0, 80)));
    // rows that mention Expiry / MFG / M.R / Rate-
    say('labels', await page.evaluate(() => [...document.querySelectorAll('div,span,label,td')]
      .filter((e) => e.children.length === 0 && /expir|mfg|m\.r\.|rate-b|rate b|caption|history/i.test((e as HTMLElement).innerText || ''))
      .map((e) => (e as HTMLElement).innerText.trim()).filter((t) => t.length < 70).slice(0, 60)));
    // rows with a Configure button
    say('configureRows', await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.innerText.trim() === 'Configure')
      .map((b) => { const row = b.closest('.row') as HTMLElement | null; return (row?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 70); }).slice(0, 60)));
    // the row of ddl5097: its HTML (History icon)
    say('row5097', await page.evaluate(() => {
      const s = document.getElementById('ddl5097'); const r = s?.closest('.row') as HTMLElement | null;
      return (r?.outerHTML || '').replace(/\s+/g, ' ').slice(0, 1500);
    }));
  } catch (e) { say('ERR main', String(e).slice(0, 300)); }
  // History of ddl5097
  try {
    const row = page.locator("xpath=//select[@id='ddl5097']/ancestor::div[contains(@class,'row')][1]");
    await ui.search(app, 'Round off Required in Sale?');
    await row.locator('svg:has(title:text-is("History"))').first().click({ timeout: 8000 });
    await page.waitForTimeout(3000);
    const apply = page.locator('xpath=//app-controlroom-history//button[normalize-space()="Apply"]');
    if (await apply.count()) { await apply.first().click(); await page.waitForTimeout(3000); }
    say('history', ((await page.locator('ngb-modal-window').last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').slice(0, 1500));
    say('historyHtml', ((await page.locator('ngb-modal-window').last().innerHTML().catch(() => '')) || '').replace(/\s+/g, ' ').slice(0, 2500));
    await page.keyboard.press('Escape'); await page.waitForTimeout(1000);
    await ui.search(app, '');
  } catch (e) { say('ERR history', String(e).slice(0, 300)); }
  // Configure windows: Sale Bill and Purchase Bill
  for (const rowLabel of ['Sale Bill', 'Purchase Bill', 'Purchase', 'Sale']) {
    try {
      const btn = page.locator(`xpath=//div[contains(@class,'row')][./div[normalize-space()='${rowLabel}']]//button[normalize-space()='Configure']`).first();
      if (!(await btn.count())) { say(`cfg ${rowLabel}`, 'no such row'); continue; }
      await btn.scrollIntoViewIfNeeded();
      await btn.click();
      await page.waitForTimeout(3000);
      say(`cfg ${rowLabel} fields`, await page.evaluate(CONFIG_FIELDS_JS));
      say(`cfg ${rowLabel} buttons`, await page.evaluate(() => {
        const m = [...document.querySelectorAll('ngb-modal-window')].pop();
        return m ? [...m.querySelectorAll('button, a')].map((b) => { const row = b.closest('.row') as HTMLElement | null; return `${(b as HTMLElement).innerText.trim()}@${(row?.innerText || '').replace(/\s+/g, ' ').slice(0, 50)}`; }).slice(0, 40) : null;
      }));
      // an expiry Configure inside
      const exp = page.locator("xpath=(//ngb-modal-window)[last()]//div[contains(@class,'row')][contains(normalize-space(.),'Expiry')]//button[normalize-space()='Configure']").first();
      if (await exp.count()) {
        await exp.click(); await page.waitForTimeout(2500);
        say(`cfg ${rowLabel} expiry window`, await page.evaluate(CONFIG_FIELDS_JS));
        await page.keyboard.press('Escape'); await page.waitForTimeout(1500);
        say(`after expiry esc`, ((await page.locator('ngb-modal-window').last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').slice(0, 200));
      }
      for (let i = 0; i < 3 && (await page.locator('ngb-modal-window').count()); i++) {
        const t = ((await page.locator('ngb-modal-window').last().innerText().catch(() => '')) || '');
        if (/Save Changes/i.test(t)) { say('subwindow alert', t.replace(/\s+/g, ' ').slice(0, 200)); await page.locator(ui.DONT_SAVE_BTN).first().click().catch(() => page.keyboard.press('Escape')); }
        else await page.keyboard.press('Escape');
        await page.waitForTimeout(1200);
      }
    } catch (e) { say(`ERR cfg ${rowLabel}`, String(e).slice(0, 300)); }
  }
  await leave();
  say('url after leave', page.url());
  // Sale bill: windows, party list, gear popup
  try {
    await app.press('Alt+h'); await app.click('#btnYes', { optional: true, insideModal: true }); await app.sleep(2);
    await app.press('Alt+n');
    await app.sleep(6);
    say('salebill modal', ((await page.locator('ngb-modal-window').last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').slice(0, 600));
    for (const p of ['QA_Party_Debtor', 'QA_CR2']) {
      const box = page.locator('xpath=//ngb-modal-window//input[@id="SearchBox"]').first();
      if (await box.count()) { await box.fill(p); await page.waitForTimeout(2500); say(`party ${p}`, await page.locator(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${p}"]`).count()); }
    }
    await page.keyboard.press('Escape'); await page.waitForTimeout(1500);
    say('salebill form fields', await page.evaluate(() => [...document.querySelectorAll('input[formcontrolname], select[formcontrolname]')]
      .filter((e) => (e as HTMLElement).getClientRects().length).map((e) => `${e.getAttribute('formcontrolname')}=${(e as HTMLInputElement).value}`).slice(0, 40)));
    say('mydate', await page.locator('xpath=//input[contains(@class,"mydate")]').first().inputValue().catch(() => '-'));
    await page.locator('#aControlRoomSetting').first().click({ timeout: 8000 });
    await page.waitForTimeout(3000);
    say('salebill gear', await page.evaluate(() => [...document.querySelectorAll('select')].filter((s) => s.getClientRects().length).map((s) => {
      let r: HTMLElement | null = s; let t = '';
      for (let k = 0; k < 4 && r?.parentElement; k++) { r = r.parentElement; t = (r.innerText || '').split('\n')[0].trim(); if (t) break; }
      return `${s.id}|${t}|${s.options[s.selectedIndex]?.text}`;
    }).slice(0, 80)));
    say('salebill gear text', ((await page.locator('body').innerText()) || '').match(/Advance Setting|Round off[^\n]*/g));
    await page.evaluate(() => { const b = [...document.querySelectorAll('button.itemcontrolClose')].find((e) => e.getBoundingClientRect().width > 0) as HTMLElement | undefined; b?.click(); });
    await page.waitForTimeout(1500);
  } catch (e) { say('ERR salebill', String(e).slice(0, 300)); }
  try {
    await app.press('Alt+h'); await app.click('#btnYes', { optional: true, insideModal: true }); await app.sleep(2);
    await app.press('Alt+i'); await app.sleep(4);
    for (const it of ['QA_Item_GST5', 'QA_Item_Exempt', 'QA_Item_GST12', 'QA_BATCH_ITEM']) {
      await page.locator('input[placeholder="Search here.."]').first().fill(it); await page.waitForTimeout(2500);
      say(`item ${it}`, await page.locator(`xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${it}"]]`).count());
    }
    await app.press('Alt+h'); await app.click('#btnYes', { optional: true, insideModal: true }); await app.sleep(2);
    say('sale menu', await page.evaluate(() => [...document.querySelectorAll('a.menulink, #nav a')].map((a) => (a as HTMLElement).innerText.trim()).filter((t) => /challan|sale/i.test(t)).slice(0, 40)));
  } catch (e) { say('ERR items', String(e).slice(0, 300)); }
});
