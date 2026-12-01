import { cp, access, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(scriptDirectory, '..');
const standaloneRoot = path.join(frontendRoot, '.next', 'standalone');
const standaloneNextRoot = path.join(standaloneRoot, '.next');

async function exists(target) {
  try {
    await access(target);
    return true;
  } catch {
    return false;
  }
}

if (!(await exists(path.join(standaloneRoot, 'server.js')))) {
  throw new Error(
    'Standalone server.js was not generated. Build with NEXT_OUTPUT_STANDALONE=true before packaging.',
  );
}

await mkdir(standaloneNextRoot, { recursive: true });

const staticSource = path.join(frontendRoot, '.next', 'static');
const staticDestination = path.join(standaloneNextRoot, 'static');

if (await exists(staticSource)) {
  await cp(staticSource, staticDestination, { recursive: true, force: true });
}

const publicSource = path.join(frontendRoot, 'public');
const publicDestination = path.join(standaloneRoot, 'public');

if (await exists(publicSource)) {
  await cp(publicSource, publicDestination, { recursive: true, force: true });
}

console.log('Standalone package prepared: frontend/.next/standalone');
console.log('Deploy the contents of .next/standalone as the Node application root.');
console.log('Start command: node server.js');
