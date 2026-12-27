import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

export const REPO_ROOT = path.resolve(here, '../..');
export const SITE_ROOT = path.resolve(here, process.env.SITE_ROOT || '../../prerender/output/wwwroot');
export const PORT = Number(process.env.E2E_PORT || 8590);
