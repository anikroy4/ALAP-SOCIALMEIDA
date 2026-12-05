import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const backendMarker = path.join(rootDir, 'backend', 'node_modules', 'cookie-parser', 'package.json');
const frontendDistIndex = path.join(rootDir, 'frontend', 'dist', 'index.html');
const commitStampFile = path.join(rootDir, 'frontend', 'dist', '.render-commit');

const force = process.argv.includes('--force');
const commit = (process.env.RENDER_GIT_COMMIT || '').trim();

const builtForCurrentCommit =
  Boolean(commit) &&
  fs.existsSync(frontendDistIndex) &&
  fs.existsSync(commitStampFile) &&
  fs.readFileSync(commitStampFile, 'utf8').trim() === commit;

function run(cmd) {
  console.log(`[render-build] > ${cmd}`);
  execSync(cmd, { cwd: rootDir, stdio: 'inherit' });
}

if (force || !fs.existsSync(backendMarker) || (commit && !builtForCurrentCommit)) {
  run('npm --prefix backend install --omit=dev');
} else {
  console.log('[render-build] Backend dependencies already up to date; skipping.');
}

if (force || !fs.existsSync(frontendDistIndex) || (commit && !builtForCurrentCommit)) {
  run('npm --prefix frontend install --include=dev');
  run('npm --prefix frontend run build');
  if (commit) {
    fs.writeFileSync(commitStampFile, commit, 'utf8');
  }
} else {
  console.log('[render-build] Frontend dist already built for this commit; skipping.');
}
