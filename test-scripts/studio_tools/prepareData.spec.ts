/**
 * Test Studio tool: the QA test data a run needs, made BEFORE its tests start (24-Dec-2026).
 *
 * Opens the QA company $STUDIO_DATA_COMPANY with the QA's own login and URL (as a test does: the login's company map
 * applies) and makes sure the records $STUDIO_DATA_NAMES (comma separated, names of test-scripts/lib/qa_data.json)
 * are there, creating each missing one (lib/qaData.ts). One line per record is printed as '  [data] ...' (the Run
 * screen shows them) and STUDIO_DIRECT_OUT/data.json is written as it goes:
 * {company, have, created, failed: {name: why}, unknown}.
 * Only QA_ records in a QA company are made; nothing else is opened or changed.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { test } from '../lib/fixtures';
import { ensureQaData, type DataResult } from '../lib/qaData';

test('Studio tool: prepare the test data', async ({ app }) => {
  const out = process.env.STUDIO_DIRECT_OUT || path.join('test-results', 'studio');
  fs.mkdirSync(out, { recursive: true });
  const company = String(process.env.STUDIO_DATA_COMPANY || '').trim();
  const names = String(process.env.STUDIO_DATA_NAMES || '').split(',').map((x) => x.trim()).filter((x) => x.startsWith('QA_'));
  test.setTimeout((5 + names.length * 4) * 60_000);
  const say = (m: string) => console.log(`  [data] ${m}`);
  const save = (r: Partial<DataResult>) => fs.writeFileSync(path.join(out, 'data.json'), JSON.stringify({ company, ...r }), 'utf-8');
  save({ have: [], created: [], failed: {}, unknown: [] });
  if (!company.startsWith('QA ') || !names.length) throw new Error('A QA company and the QA_ records are needed');
  say(`Opening ${company}`);
  await app.useCompany(company, { noBaseline: true });
  const r = await ensureQaData(app, names, say, save);
  save(r);
  say(`Done: ${r.have.length} there, ${r.created.length} created` + (Object.keys(r.failed).length ? `, ${Object.keys(r.failed).length} could not be created` : ''));
});
