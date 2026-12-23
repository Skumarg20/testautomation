#!/usr/bin/env node
/**
 * Run ONE shard of one wave with Playwright (Node only, no other dependency: works on the Playwright Docker image,
 * a Linux agent and a Windows agent alike). Called by the Jenkinsfile from the workspace root:
 *
 *   node backend/ci/tia/run-shard.mjs --wave fast --slot 3 [--serial] [--fail-fast]
 *
 * Reads   out/shards/<wave>/slot-<slot>.txt   (or serial.txt with --serial)
 * Runs    npx playwright test -c ci.config.ts <files...>   in test-scripts/
 * Copies  test-scripts/ci-results/  ->  res-<wave>-<slot|serial>/   (archived + stashed by Jenkins for the report)
 *
 * Exit codes
 *   0  ran; test failures are judged by the report, not by the exit code (other waves must still run)
 *   1  --fail-fast (smoke) and at least one test failed -> the pipeline stops: deployment broken
 *   2  infrastructure failure: no results.json (browser/agent crashed, npx missing, ...)
 * The credential arrives as MARGBOOKS_USER / MARGBOOKS_PASS (Jenkins withCredentials) and is never printed.
 */
import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const flag = (name) => args.includes(`--${name}`);

const wave = opt('wave');
const slot = opt('slot') ?? '1';
const serial = flag('serial');
const failFast = flag('fail-fast');
if (!wave) { console.error('usage: run-shard.mjs --wave <w> --slot <k> [--serial] [--fail-fast]'); process.exit(2); }

const root = process.cwd();
const listFile = path.join(root, 'out', 'shards', wave, serial ? 'serial.txt' : `slot-${slot}.txt`);
const files = fs.existsSync(listFile)
  ? fs.readFileSync(listFile, 'utf-8').split(/\r?\n/).map((s) => s.trim()).filter(Boolean) : [];
const tag = `${wave}-${serial ? 'serial' : slot}`;
const outDir = path.join(root, `res-${tag}`);

if (!files.length) { console.log(`[shard ${tag}] nothing to run`); process.exit(0); }
if (!process.env.MARGBOOKS_USER || !process.env.MARGBOOKS_PASS) {
  console.error(`[shard ${tag}] MARGBOOKS_USER / MARGBOOKS_PASS are empty: check the Jenkins credential for slot ${slot}`);
  process.exit(2);
}
console.log(`[shard ${tag}] ${files.length} spec file(s); credential slot ${slot} (masked)`);

const pwDir = path.join(root, 'test-scripts');
const results = path.join(pwDir, 'ci-results');
fs.rmSync(results, { recursive: true, force: true });

const env = {
  ...process.env,
  STUDIO_RUN_CREDS: '1',                 // user/password from the environment, never config/environments.json
  ALLOW_DESTRUCTIVE: 'true',             // writes only in QA test companies (lib/qaCompany.isTestCompany)
  STUDIO_BASELINE_EACH_TEST: 'true',
  HEADLESS: 'true',
  BROWSER_MAXIMIZE: 'false',
  PW_RESULTS_DIR: 'ci-results',
  PW_RETRIES: failFast ? '0' : (process.env.TIA_RETRIES || '1'),
  PW_MAX_FAILURES: failFast ? '1' : '0',
  PW_TEST_TIMEOUT_MS: process.env.TIA_TEST_TIMEOUT_MS || '900000',
};
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const r = spawnSync(npx, ['playwright', 'test', '-c', 'ci.config.ts', ...files], {
  cwd: pwDir, env, stdio: 'inherit', shell: process.platform === 'win32',
});
const rc = r.status ?? 2;
console.log(`[shard ${tag}] playwright exit code ${rc}`);

fs.rmSync(outDir, { recursive: true, force: true });
if (fs.existsSync(results)) fs.cpSync(results, outDir, { recursive: true });
if (!fs.existsSync(path.join(outDir, 'results.json'))) {
  console.error(`[shard ${tag}] no results.json - infrastructure failure`);
  process.exit(2);
}
process.exit(failFast && rc !== 0 ? 1 : 0);
