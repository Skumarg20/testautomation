/**
 * Control Room 'GST RCM' (select#ddl4356) read / set with raw Playwright calls (no App steps), so it also works after an
 * App step failed (App steps are no-ops then) - used to put GST RCM back in a finally block (TC_CACC_145, 18-Dec-2026).
 * The setting is not in the quick API map; this drives the Control Room screen: search, select, Esc > Save > OK.
 */
import type { Page } from '@playwright/test';

const SEARCH = 'input[placeholder="Search"]:visible:not(#controlRoomSearchField)';
const SEL = 'select#ddl4356';

async function open(page: Page): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Escape').catch(() => undefined);
    await page.waitForTimeout(600);
    const yes = page.locator('ngb-modal-window:visible #btnYes').first();
    if (await yes.count()) await yes.click().catch(() => undefined);
  }
  const base = new URL(page.url()).origin;
  await page.goto(base + '/mstr/margsetup-controlroom');
  await page.waitForTimeout(5000);
  const box = page.locator(SEARCH).first();
  await box.waitFor({ timeout: 30000 });
  await box.fill('');
  await box.pressSequentially('GST RCM', { delay: 40 });
  await page.waitForTimeout(2500);
}

const shown = (page: Page) => page.locator(SEL).first().evaluate((e) => { const s = e as HTMLSelectElement; return s.options[s.selectedIndex]?.text.trim() || ''; });

/** Read GST RCM. */
export async function readRcm(page: Page): Promise<string> {
  await open(page);
  const v = await shown(page);
  await page.goto(new URL(page.url()).origin + '/dashboard');
  await page.waitForTimeout(3000);
  return v;
}

/** Set GST RCM to `value` (Yes / No) and save; returns the value read back. */
export async function setRcm(page: Page, value: string): Promise<string> {
  await open(page);
  if ((await shown(page)) !== value) {
    await page.selectOption(SEL, { label: value });
    await page.waitForTimeout(800);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(1500);
    await page.click('xpath=//ngb-modal-window//button[normalize-space()="Save"]');
    await page.waitForTimeout(2500);
    await page.click('xpath=//ngb-modal-window//button[normalize-space()="OK"]').catch(() => undefined);
    await page.waitForTimeout(8000);
    await open(page);
  }
  const now = await shown(page);
  await page.goto(new URL(page.url()).origin + '/dashboard');
  await page.waitForTimeout(3000);
  return now;
}
