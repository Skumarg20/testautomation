// TC_AUTH_026: Role rights in the session   (P2)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none. Uses the run's shared signed-in session (QA account = super admin) in the default QA company
// (os.COMPANY; sheet: any QA test company). Reads Local Storage key names and the SIZE of RoleRight only; the
// content is never copied or printed.
// Not covered (sheet): "for other roles the content should differ per role" - no other role account exists.
// Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const wrapped = (name: string) => JSON.stringify({ key: name, session: 'mb-session' });

test('Role rights in the session → RoleRight and Commonrigths keys exist after login; RoleRight is a large JSON (about 0.9 MB for super admin)',
  { tag: ['@TC_AUTH_026', '@p2', '@auth', '@roles', '@session'] }, async ({ app }) => {
  app.meta({ id: 'TC_AUTH_026', createsData: false });
  const page = app.page;
  await app.useCompany(os.COMPANY);

  let keys: string[] = [];
  await test.step('1. Press F12 > Application > Local Storage > https://premargbooks.com', async () => {
    keys = await page.evaluate(() => Object.keys(window.localStorage));
    expect(keys.length, 'Local Storage of the app has keys').toBeGreaterThan(0);
  });

  await test.step('2. Find the RoleRight key and the Commonrigths key', async () => {
    for (const name of ['RoleRight', 'Commonrigths']) {
      expect(keys.includes(wrapped(name)) || keys.includes(name), `the ${name} key exists after login`).toBe(true);
    }
  });

  await test.step('3. Look at the size of the RoleRight value (do not copy content)', async () => {
    const info = await page.evaluate((names) => {
      const raw = window.localStorage.getItem(names[0]) ?? window.localStorage.getItem(names[1]);
      if (raw === null) return { size: -1, json: false };
      let json = true;
      try { JSON.parse(raw); } catch { json = false; }
      return { size: raw.length, json };
    }, [wrapped('RoleRight'), 'RoleRight']);
    expect(info.size, 'RoleRight has a value').toBeGreaterThan(0);
    expect(info.json, 'RoleRight is a JSON').toBe(true);
    // QUESTION: the sheet says "about 0.9 MB for super admin"; asserted as the size rounded to 0.1 MB (10^6 characters) = 0.9.
    expect(Math.round(info.size / 1e5) / 10, 'RoleRight is about 0.9 MB for super admin').toBe(0.9);
  });

  await os.home(app);
});
