import { cp, rm, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = process.env.APP_DIR ?? '/downloads/quran';

await rm(path.join(root, 'src'), { recursive: true, force: true });
await rm(path.join(root, 'public'), { recursive: true, force: true });
await mkdir(path.join(root, 'public'), { recursive: true });
await cp(path.join(app, 'src'), path.join(root, 'src'), { recursive: true });
await cp(path.join(app, 'public'), path.join(root, 'public'), { recursive: true });
await cp(path.join(root, 'assets-public'), path.join(root, 'public'), { recursive: true });
console.log('synced app source from', app);
