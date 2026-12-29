import { cp, mkdir, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sites = [
  { name: 'my-jalna', output: '' },
  { name: 'jalna-investment', output: 'industrial-summit' },
  { name: 'jalna-sports-fest', output: 'sports-fest' },
];

for (const site of sites) {
  const result = spawnSync('npm', ['run', 'build'], {
    cwd: join(root, site.name),
    stdio: 'inherit',
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

const publishDirectory = join(root, 'dist');
await rm(publishDirectory, { recursive: true, force: true });

for (const site of sites) {
  const destination = join(publishDirectory, site.output);
  await mkdir(destination, { recursive: true });
  await cp(join(root, site.name, 'dist'), destination, { recursive: true });
}

// The match pages use the Carnival's assets but have short, shareable URLs.
for (const route of ['fixtures', 'results']) {
  await cp(join(publishDirectory, 'sports-fest', route), join(publishDirectory, route), { recursive: true });
}

console.log('Combined site ready: / for Jalna First, /events for Upcoming and Past Events, /industrial-summit for the Industrial Summit and /sports-fest for the Sports Carnival, including /fixtures and /results.');
