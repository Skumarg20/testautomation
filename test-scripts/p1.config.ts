/**
 * The main config, limited to the tests listed in a file (one path per line, relative to test-scripts/): a run of hundreds of
 * specs does not fit on a Windows command line. Usage:  RUN_LIST=../artifacts/pw_port/run_order.txt npx playwright test -c p1.config.ts
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import base from './playwright.config';

const HERE = path.dirname(fileURLToPath(import.meta.url));

const list = process.env.RUN_LIST ?? '../artifacts/pw_port/run_order.txt';
const files = fs.readFileSync(path.resolve(HERE, list), 'utf-8').split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  .map((l) => l.replace(/^tests\//, ''));

export default { ...base, testMatch: files };
