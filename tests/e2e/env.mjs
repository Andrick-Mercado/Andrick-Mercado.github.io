import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

export const SITE_ROOT = path.resolve(here, process.env.SITE_ROOT || '../../output');
export const PORT = Number(process.env.E2E_PORT || 8590);
