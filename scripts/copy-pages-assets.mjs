import { cp } from 'node:fs/promises';
import { resolve } from 'node:path';

const rootDir = process.cwd();

await cp(resolve(rootDir, 'public/images'), resolve(rootDir, 'images'), {
  recursive: true
});

await cp(resolve(rootDir, 'public/data'), resolve(rootDir, 'data'), {
  recursive: true
});
