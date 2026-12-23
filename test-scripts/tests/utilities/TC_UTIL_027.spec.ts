// TC_UTIL_027: Dashboard "Last Sync : date | time" after Refresh   (P2; data-sync-offline DS-27, owned by dashboard DB-06)
// Source: test-cases/library/utilities.yaml (draft, no steps; its title/expected were cut at the '|') +
// backend/config/case_details.json (the sheet steps below, word for word).
// The Refresh control: code KB DashBoardComponent - its label "Refresh Dashboard", (click) refreshDashBoard sets the
// Last Sync time to now (dashboard.component.ts:2110-2114, data-syncreport dashBoardTime). Exact place UNVERIFIED (sheet ref).
// "Later than before": the Last Sync line shows minutes, so when it already shows the current minute the script waits
// for the next minute before Refresh (else an honest refresh could show the same minute).
// The date/time format of the line is not in the sources: dd-MM-yyyy or dd/MM/yyyy and hh:mm [AM|PM] are read.
// Company: QA Chemist (the sheet's). Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import { getToasts, pageNow } from '../../lib/safety';

/** 'Last Sync : 16-12-2026 | 10:42 AM' -> { date: '16-12-2026', minutes: 642 } (null when not read). */
function parse(line: string): { date: string; minutes: number } | null {
  const d = line.match(/(\d{2})[-/](\d{2})[-/](\d{4})/);
  const t = line.match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?/i);
  if (!d || !t) return null;
  let h = Number(t[1]) % (t[3] ? 12 : 24);
  if (t[3] && /pm/i.test(t[3])) h += 12;
  return { date: `${d[1]}-${d[2]}-${d[3]}`, minutes: h * 60 + Number(t[2]) };
}

const pad = (n: number) => String(n).padStart(2, '0');

test('Dashboard "Last Sync : date | time" after Refresh',
  { tag: ['@TC_UTIL_027', '@p2', '@utilities', '@dashboard'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_027', createsData: false });
  const page = app.page;
  const lastSync = page.getByText(/Last Sync\s*:/).first();
  const read = async () => ((await lastSync.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
  let before = '';

  await test.step('1. Open the Dashboard', async () => {
    await app.useCompany('QA Chemist');
    await app.openScreen('dashboard');
    await app.waitText('Last Sync');
    await app.sleep(2);
  });

  await test.step('2. Read the "Last Sync : <date> | <time>" text on the dashboard', async () => {
    before = await read();
    await app.note(`Last Sync before: ${JSON.stringify(before)}`);
    expect(parse(before), `the Last Sync line has a date and a time: ${JSON.stringify(before)}`).not.toBeNull();
    const now = new Date();
    if (parse(before)!.minutes === now.getHours() * 60 + now.getMinutes()) await page.waitForTimeout((61 - now.getSeconds()) * 1000);
  });

  let since = 0;
  await test.step("3. Click the dashboard's Refresh / Sync button", async () => {
    since = await pageNow(page);
    await page.getByTitle('Refresh Dashboard').or(page.getByText('Refresh Dashboard', { exact: true })).first().click();
  });

  await test.step('4. Wait until the dashboard tiles reload', async () => {
    await app.sleep(3);
    await app.waitText('Last Sync', { note: 'the dashboard is drawn again' });
    await app.sleep(3);
  });

  await test.step('5. Read "Last Sync" again', async () => {
    const after = await read();
    await app.note(`Last Sync after: ${JSON.stringify(after)}`);
    await app.screenshot('TC_UTIL_027');
    const a = parse(after);
    const b = parse(before)!;
    expect(a, `the Last Sync line has a date and a time: ${JSON.stringify(after)}`).not.toBeNull();
    // Expected 1: today's date and the current time (within a minute)
    const now = new Date();
    expect(a!.date, "Last Sync shows today's date").toBe(`${pad(now.getDate())}-${pad(now.getMonth() + 1)}-${now.getFullYear()}`);
    expect(Math.abs(a!.minutes - (now.getHours() * 60 + now.getMinutes())), 'Last Sync shows the current time (within a minute)').toBeLessThanOrEqual(1);
    // Expected 2: later than before
    expect(a!.date !== b.date || a!.minutes > b.minutes, `the time is later than before (${before} -> ${after})`).toBe(true);
    // Expected 3: no error
    const errs = (await getToasts(page)).filter((t) => Number(t.at ?? 0) >= since).map((t) => String(t.t ?? '')).filter((t) => /error|fail|unable|went wrong/i.test(t));
    expect(errs, 'no error after Refresh').toEqual([]);
  });
});
