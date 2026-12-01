#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(process.argv[2] || process.cwd());
const frontend = path.join(root, 'frontend');
const inventoryFile = path.join(frontend, 'services', 'endpoint-inventory.ts');
const checks = [];
const check = (name, pass, detail = '') => checks.push({ name, pass: Boolean(pass), detail });

if (!fs.existsSync(inventoryFile)) {
  process.stderr.write(`Frontend endpoint inventory not found: ${inventoryFile}\n`);
  process.exit(2);
}

const inventoryText = fs.readFileSync(inventoryFile, 'utf8');
const countMatch = inventoryText.match(/BACKEND_ENDPOINT_COUNT\s*=\s*(\d+)/);
const arrayStart = inventoryText.indexOf('export const backendEndpointInventory = [');
const arrayEnd = inventoryText.indexOf('] as const', arrayStart);
if (arrayStart < 0 || arrayEnd < 0) {
  process.stderr.write('Could not parse backendEndpointInventory.\n');
  process.exit(2);
}

const arrayBody = inventoryText.slice(
  arrayStart + 'export const backendEndpointInventory = ['.length,
  arrayEnd,
);
const entries = [...arrayBody.matchAll(/\{"method":"([A-Z]+)","path":"([^"]+)"/g)]
  .map((match) => ({ method: match[1], path: match[2].replace(/^\/api/, '') }));
const inventorySet = new Set(entries.map((entry) => `${entry.method} ${entry.path}`));
check(
  'Endpoint inventory count matches its entries',
  Number(countMatch?.[1]) === entries.length,
  `declared=${countMatch?.[1] ?? 'missing'}, actual=${entries.length}`,
);

const serviceRoot = path.join(frontend, 'services');
const serviceFiles = fs.readdirSync(serviceRoot)
  .filter((name) => name.endsWith('.ts') && name !== 'endpoint-inventory.ts');
const unmatched = [];
for (const file of serviceFiles) {
  const source = fs.readFileSync(path.join(serviceRoot, file), 'utf8');
  const pairs = [...source.matchAll(/method:\s*'([A-Z]+)'\s*,\s*path:\s*'([^']+)'/g)];
  for (const pair of pairs) {
    const key = `${pair[1]} ${pair[2]}`;
    if (!inventorySet.has(key)) unmatched.push(`${file}: ${key}`);
  }
}
check(
  'Every literal frontend service endpoint is present in the backend endpoint inventory',
  unmatched.length === 0,
  unmatched.join('; '),
);

const unsupportedTelegramFiles = [
  'hooks/use-telegram.ts',
  'services/telegram.service.ts',
  'types/endpoint-args/telegram.ts',
];
const remainingTelegramFiles = unsupportedTelegramFiles
  .filter((file) => fs.existsSync(path.join(frontend, file)));
check(
  'Unsupported Telegram webhook client files are absent',
  remainingTelegramFiles.length === 0,
  remainingTelegramFiles.join(', '),
);

const unsupportedTelegramRoute = entries.some((entry) => entry.path === '/telegram/webhook');
check(
  'No unsupported Telegram webhook route is advertised',
  !unsupportedTelegramRoute,
);

const failed = checks.filter((item) => !item.pass);
process.stdout.write(`${JSON.stringify({ checksPassed: checks.length - failed.length, checksTotal: checks.length, checks }, null, 2)}\n`);
process.exit(failed.length ? 1 : 0);
