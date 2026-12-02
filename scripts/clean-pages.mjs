import { rm } from 'node:fs/promises';
import { resolve } from 'node:path';

const rootDir = process.cwd();
const targets = ['assets', 'data', 'images', 'index.html'];

await Promise.all(
  targets.map((target) =>
    rm(resolve(rootDir, target), { force: true, recursive: true })
  )
);
