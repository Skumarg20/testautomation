#!/usr/bin/env node
/**
 * compare-runs.mjs - the same cases on two environments, side by side (1-Jan-2027, phase 3 of "Stable tests across
 * many environments"). Reads two pool runs (their results.jsonl, or the out folders that hold one) and writes a table
 * that says, per case, what the difference most likely means:
 *
 *   node tools/compare-runs.mjs <base run> <new run> [--out file.md] [--names prod,pre]
 *
 *   passed on base, failed on new   -> CHANGED: the new environment behaves differently at that step - a release risk
 *                                      to check with the developers (the test itself passed on base)
 *   blocked on new                  -> SETUP (its line says data) or ENVIRONMENT (its line says environment)
 *   failed on base, passed on new   -> FIXED on new (or flaky on base)
 *   env on either                   -> ENVIRONMENT: the server did not answer; run it again
 *   same status                     -> same
 * Plain Node, no dependencies, reads only.
 */
import fs from 'node:fs';
import path from 'node:path';

function args(argv) {
  const o = { runs: [], out: '', names: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') o.out = path.resolve(argv[++i] || '');
    else if (a === '--names') o.names = String(argv[++i] || '').split(',').map((x) => x.trim());
    else o.runs.push(a);
  }
  if (o.runs.length !== 2) throw new Error('usage: compare-runs.mjs <base run> <new run> [--out file.md] [--names base,new]');
  return o;
}

/** The last counted result per TC of one run (an env retry's final answer wins over its attempts). */
export function readRun(p) {
  const f = fs.existsSync(p) && fs.statSync(p).isDirectory() ? path.join(p, 'results.jsonl') : p;
  const out = new Map();
  let build = '';
  for (const line of fs.readFileSync(f, 'utf-8').split(/\r?\n/)) {
    if (!line.trim()) continue;
    let r;
    try { r = JSON.parse(line); } catch { continue; }
    if (r.build && !build) build = r.build;
    if (r.counted === false || !r.tc || r.tc === '_ready') continue;
    out.set(r.tc, r);
  }
  return { file: f, results: out, build };
}

export function verdict(a, b) {
  const sa = a?.status || 'not run';
  const sb = b?.status || 'not run';
  if (sa === 'env' || sb === 'env') return 'ENVIRONMENT';
  if (sa === sb) return 'same';
  if (sa === 'passed' && sb === 'failed') return 'CHANGED';
  // blocked on the new run: its own line says why (setup data, or an environment that did not answer / a setting it
  // would not keep) - whatever the base run did, that is the next thing to look at
  if (sb === 'blocked') return /BLOCKED \(environment\)/.test(String(b?.error || '')) ? 'ENVIRONMENT' : 'SETUP';
  if (sa === 'failed' && sb === 'passed') return 'FIXED';
  if (sb === 'not run' || sa === 'not run') return 'only one ran';
  return 'different';
}

function main() {
  const o = args(process.argv.slice(2));
  const [A, B] = o.runs.map(readRun);
  const [na, nb] = [o.names[0] || 'base', o.names[1] || 'new'];
  const tcs = [...new Set([...A.results.keys(), ...B.results.keys()])].sort();
  const rows = tcs.map((tc) => {
    const a = A.results.get(tc); const b = B.results.get(tc);
    return { tc, a: a?.status || 'not run', b: b?.status || 'not run', v: verdict(a, b), why: String((b && b.status !== 'passed' ? b.error : a && a.status !== 'passed' ? a.error : '') || '').replace(/\|/g, '/').slice(0, 160) };
  });
  const order = ['CHANGED', 'SETUP', 'ENVIRONMENT', 'different', 'FIXED', 'only one ran', 'same'];
  rows.sort((x, y) => order.indexOf(x.v) - order.indexOf(y.v) || x.tc.localeCompare(y.tc));
  const count = (v) => rows.filter((r) => r.v === v).length;
  const lines = [
    `# ${na} vs ${nb}: ${tcs.length} cases`,
    '',
    `- ${na}: ${A.file}${A.build ? ` (build ${A.build})` : ''}`,
    `- ${nb}: ${B.file}${B.build ? ` (build ${B.build})` : ''}`,
    '',
    `CHANGED ${count('CHANGED')} (passed on ${na}, failed on ${nb}: check with the developers) · SETUP ${count('SETUP')} · `
      + `ENVIRONMENT ${count('ENVIRONMENT')} · FIXED ${count('FIXED')} · same ${count('same')}`,
    '',
    `| TC | ${na} | ${nb} | meaning | ${nb} error (or ${na}'s) |`,
    '|---|---|---|---|---|',
    ...rows.map((r) => `| ${r.tc} | ${r.a} | ${r.b} | ${r.v} | ${r.why} |`),
    '',
  ];
  const text = lines.join('\n');
  if (o.out) { fs.writeFileSync(o.out, text, 'utf-8'); console.log(`written: ${o.out}`); }
  console.log(text);
}

const self = process.argv[1] ? path.resolve(process.argv[1]).toLowerCase() : '';
if (self.endsWith(path.join('tools', 'compare-runs.mjs').toLowerCase())) {
  try { main(); } catch (e) { console.error(`compare-runs: ${e.message}`); process.exit(2); }
}
